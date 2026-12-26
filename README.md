# University Course Platform — Assignment 3 (Express 5 + PostgreSQL + Open Library API)

**Student:** Dias Salimzhan  
**Student ID:** 254959  
**Group:** SE-2522  
**Variant:** Variant 10 — University Course Platform  
**Main Resource:** `Course` (`code`, `title`, `credits`, `trimester`, `language`, `capacity`, `topic`, `recommended_book`)  
**Branch / Tag:** `a3` / `a3-final`

## Overview

This project upgrades the Assignment 2 University Course Platform from JSON-file storage to a **PostgreSQL** relational database designed from an ER model (`students`, `courses`, `enrollments`). It keeps all server-rendered **EJS** pages working and adds a full **JSON REST API** with parameterized queries, a transactional enrollment flow, an aggregate SQL report, and server-side integration with the **Open Library Subjects API** (with timeout, error mapping, and 10-minute in-memory caching).

## Dependencies

- Runtime dependencies: `express` (^5.1.0), `ejs` (^3.1.10), `pg` (^8.23.1), `dotenv` (^18.0.10).
- Why **`pg` (node-postgres)** instead of Sequelize? Direct parameterized SQL queries (`$1, $2, ...`) give full control over `JOIN`, `json_agg`, `SELECT ... FOR UPDATE` row locking, and `GROUP BY` aggregate reports without hiding the underlying SQL.
- Development dependency: `supertest` (^7.0.0) — used in `tests/app.test.js`.

## ER Diagram (R1)

```mermaid
erDiagram
    STUDENTS ||--o{ ENROLLMENTS : "enrolls in (1:N)"
    COURSES ||--o{ ENROLLMENTS : "has (1:N)"
    STUDENTS {
        bigint id PK
        varchar student_code UK
        varchar full_name
        varchar email UK
        varchar major
        int enrollment_year
        timestamptz created_at
    }
    COURSES {
        bigint id PK
        varchar code UK
        varchar title
        int credits
        int trimester
        varchar language
        int capacity
        varchar topic
        varchar recommended_book
        timestamptz created_at
    }
    ENROLLMENTS {
        bigint id PK
        bigint student_id FK
        bigint course_id FK
        int grade_percent
        varchar status
        timestamptz created_at
    }
```

### Relationship & `ON DELETE` Choices

- `students` ↔ `courses` is an **M:N** relationship modeled through the `enrollments` link table (`UNIQUE (student_id, course_id)`).
- **`enrollments.student_id → students.id` (`ON DELETE CASCADE`):** When a student record is deleted, their enrollment history rows are automatically removed so no orphan enrollments remain.
- **`enrollments.course_id → courses.id` (`ON DELETE RESTRICT`):** Prevents accidentally deleting a course that still has enrolled students. PostgreSQL raises `23503`, which the API maps to **`409 Conflict`**.

### Constraints & Indexes

- Primary keys use `BIGINT GENERATED ALWAYS AS IDENTITY`.
- `CHECK` constraints enforce: `enrollment_year BETWEEN 2019 AND 2030`, `credits BETWEEN 1 AND 10`, `trimester BETWEEN 1 AND 12`, `language IN ('en', 'ru', 'kz')`, `capacity >= 1`, `grade_percent BETWEEN 0 AND 100`, `status IN ('enrolled', 'completed', 'dropped')`.
- `UNIQUE` constraints on `students.student_code`, `students.email`, `courses.code`, and `(student_id, course_id)` in `enrollments`.
- Indexes on foreign keys (`enrollments.student_id`, `enrollments.course_id`) and search/filter columns (`courses.title`, `courses.language`).

## How to Run (Clean Clone)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and set your PostgreSQL connection string:
   ```bash
   cp .env.example .env
   ```
   Example `.env`:
   ```env
   PORT=3000
   DATABASE_URL=postgres://postgres:your_password@localhost:5432/aitu_courses
   OPEN_LIBRARY_BASE_URL=[https://openlibrary.org](https://openlibrary.org)
   NAGER_DATE_BASE_URL=[https://date.nager.at/api/v3](https://date.nager.at/api/v3)
   ```
3. Create tables and insert seed data (10 courses, 6 students including `Dias Salimzhan (254959)`, 8 enrollments):
   ```bash
   npm run db:setup
   ```
4. Start the server:
   ```bash
   npm start
   ```
   The server listens on `http://localhost:3000` (or `process.env.PORT`).

Development mode with auto-reload:
```bash
npm run dev
```

Run tests:
```bash
npm test
```

## Architecture (MVC + Layers)

```text
app.js                         Express app setup (exported for tests)
server.js                      Imports app and calls app.listen()
db/
  pool.js                      Single pg.Pool instance, graceful close on SIGINT/SIGTERM
  schema.sql                   PostgreSQL DDL (3 tables, constraints, indexes)
  seed.sql                     Initial realistic seed data (includes Dias Salimzhan, 254959)
  setup.js                     Runs schema.sql and seed.sql via npm run db:setup
routes/                        Express routers (pages, courses, calculator, api)
controllers/                   Request/response orchestration (res.render / res.json)
services/
  courses.service.js           Business rules (unique code, filtering, sorting)
  openLibrary.client.js        External API client (timeout, status mapping, 10m cache)
models/
  courses.repository.js        PostgreSQL queries, JOIN, transaction, report query
middlewares/                   logger, validate(schema), load-course, not-found, error-handler
views/                         EJS templates + header/footer partials
public/                        Static CSS and client-side JS
lib/                           A1 calculator, validator, domain errors
postman/                       Postman collection and environment JSON
tests/                         calculator.test.js (A1) and app.test.js (A2)
```

Middleware chain order in `app.js`:  
`parsers & static -> logger -> routes -> not-found -> error-handler`

PostgreSQL error mapping in `middlewares/error-handler.js`:
- `23505` (unique violation) → `409 Conflict`
- `23503` (foreign key violation) → `409 Conflict`
- `23514` (check violation) → `400 Bad Request`
- `22P02` (invalid input syntax) → `400 Bad Request`

## JSON API Endpoints (R5)

| Method | Path | Body / Query Params | Success | Errors |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/courses` | `q`, `language`, `sort`, `order`, `page`, `limit` (≤ 50) | `200`, `{ data: [...], meta: { page, limit, total } }` | `400` |
| GET | `/api/courses/:id` | optional `?include=external` | `200`, course with `enrollments` array (single JOIN) | `400`, `404` |
| POST | `/api/courses` | JSON course body | `201`, created row + `Location` header | `400`, `409` |
| PUT | `/api/courses/:id` | JSON all editable fields | `200`, updated row | `400`, `404`, `409` |
| DELETE | `/api/courses/:id` | — | `204` | `404`, `409` (if referenced) |
| GET | `/api/courses/:id/enrollments` | — | `200`, enrollments array | `404` |
| POST | `/api/courses/:id/enrollments` | `{ student_id, grade_percent, status }` | `201`, created enrollment (transactional) | `400`, `404`, `409` |
| GET | `/api/reports/enrollments` | — | `200`, report rows | `400` |
| GET | `/api/external/books` | `q` (topic name) | `200`, cleaned JSON | `400`, `404`, `502`, `504` |

## Transaction (R6)

`POST /api/courses/:id/enrollments` runs inside a PostgreSQL transaction (`BEGIN` / `COMMIT` / `ROLLBACK`):
1. Locks the target course row with `SELECT id, capacity FROM courses WHERE id = $1 FOR UPDATE`.
2. Counts active enrollments (`status <> 'dropped'`).
3. If `enrolled_count >= capacity`, throws a `409 Conflict` error and rolls back.
4. Otherwise inserts the new row into `enrollments` and commits.

## Report Query (R7)

Exposed at `GET /api/reports/enrollments`:

```sql
SELECT c.id,
       c.code,
       c.title,
       c.credits,
       COUNT(e.id)::int AS enrolled_count,
       ROUND(AVG(e.grade_percent)::numeric, 2) AS avg_grade
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
GROUP BY c.id
ORDER BY enrolled_count DESC, c.code ASC;
```

## External API Integration (R8)

- **Provider:** Open Library Subjects API (`https://openlibrary.org/subjects/{topic}.json?limit=5`, no API key required).
- **Client:** `services/openLibrary.client.js` using native `fetch` with `AbortSignal.timeout(5000)`.
- **Error mapping:** invalid query → `400`, no works found → `404`, upstream 5xx/invalid JSON → `502 Bad Gateway`, timeout → `504 Gateway Timeout`.
- **Cleaned fields returned:** `topic`, `totalFoundOnServer`, `returnedCount` (computed server-side), `books` (array of `{ title, author, firstPublishYear }`), `cached`.
- **Enrichment:**
  - On create (`POST /api/courses`), auto-fills `recommended_book` from Open Library if omitted.
  - On read (`GET /api/courses/:id?include=external`), attaches `externalBooks`.
- **Caching:** Successful responses are cached in an in-memory `Map` for **10 minutes**.

## Server-Rendered Pages (A2 — kept working on PostgreSQL)

| Method | Path | Purpose | Success | Errors |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/` | Home page with domain overview and quick links | 200 | — |
| GET | `/courses` | Course list with search, filter, sort, and pagination | 200 | 400 |
| GET | `/courses/new` | Empty course creation form | 200 | — |
| POST | `/courses` | Create a new course (PRG pattern) | 303 | 400, 409 |
| GET | `/courses/:id` | Single course details page | 200 | 404 |
| GET | `/courses/:id/edit` | Prefilled course edit form | 200 | 404 |
| POST | `/courses/:id` | Update an existing course (PRG pattern) | 303 | 400, 404, 409 |
| POST | `/courses/:id/delete` | Delete a course | 303 | 404 |
| GET / POST | `/calculator` | A1 AITU GPA Calculator rendered in EJS | 200 | 400 |
| GET | `/about` | Student name, ID, variant, and domain info | 200 | — |

## Security & XSS Protection

- All user-provided values in EJS templates are rendered with `<%= %>` (HTML-escaped).
- All SQL values use parameterized placeholders (`$1, $2, ...`); `ORDER BY` column names come strictly from `SORT_WHITELIST`.
- `.env` is excluded from Git via `.gitignore`; only `.env.example` is committed.