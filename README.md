# University Course Platform — Assignment 2 (Express 5 + MVC)

**Student:** Dias Salimzhan
**Student ID:** 254959
**Group:** SE-2522
**Variant:** Variant 10 — University Course Platform
**Main Resource:** `Course` (`code`, `title`, `credits`, `trimester`, `language`, `capacity`)

## Overview

This project migrates the Assignment 1 AITU GPA Calculator into an **Express 5** web application organized with the **MVC + Service + Repository** architecture. It provides server-rendered **EJS** pages for full CRUD management of university courses, search/filter/sort/pagination, read-only JSON endpoints, custom middleware, and a central error handler.

## Dependencies

- Runtime dependencies: `express` (^5.1.0), `ejs` (^3.1.10) — no extra runtime packages are used.
- Development dependency: `supertest` (^7.0.0) — used only in `tests/app.test.js` for automated HTTP endpoint testing (Bonus).

## How to Run

```bash
npm install
npm start
```

Development mode with auto-reload:

```bash
npm run dev
```

Run all tests (A1 calculator tests + A2 API/validator tests):

```bash
npm test
```

The server listens on `http://localhost:3000` (or `process.env.PORT`).

## Architecture (MVC + Layers)

```text
app.js                     Express app setup (exported for tests)
server.js                  Imports app and calls app.listen()
routes/                    Express routers (pages, courses, calculator, api)
controllers/               Request/response orchestration (res.render / res.json)
services/                  Business rules, filtering, sorting, pagination (no req/res/status codes)
models/                    JSON file persistence with fs/promises (no req/res/validation)
middlewares/               logger, validate(schema), load-course, not-found, error-handler
views/                     EJS templates + header/footer partials
public/                    Static CSS and client-side JS
lib/                       A1 calculator, A1 validator, A1 history storage, domain errors
data/                      courses.json (10 seed records) and history.json
tests/                     calculator.test.js (A1) and app.test.js (A2)
```

Middleware chain order in `app.js`:
`parsers & static -> logger -> routes -> not-found -> error-handler`

## Server-Rendered Pages (R4)

| Method | Path | Purpose | Success | Errors |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/` | Home page with domain overview and quick links | 200 | — |
| GET | `/courses` | Course list with search (`q`), filter (`language`), sort (`sort`, `order`), and pagination (`page`, `limit`) | 200 | 400 |
| GET | `/courses/new` | Empty course creation form | 200 | — |
| POST | `/courses` | Create a new course (PRG pattern) | 303 redirect to `/courses/:id?msg=created` | 400, 409 |
| GET | `/courses/:id` | Single course details page | 200 | 404 |
| GET | `/courses/:id/edit` | Prefilled course edit form | 200 | 404 |
| POST | `/courses/:id` | Update an existing course (PRG pattern) | 303 redirect to `/courses/:id?msg=updated` | 400, 404, 409 |
| POST | `/courses/:id/delete` | Delete a course after browser confirmation | 303 redirect to `/courses?msg=deleted` | 404 |
| GET / POST | `/calculator` | A1 AITU GPA Calculator rendered in EJS | 200 | 400 |
| GET | `/about` | Student name, ID, variant, and domain info | 200 | — |

## Read-Only JSON Endpoints (R6)

| Method | Path | Purpose | Success | Errors |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/courses` | JSON array of courses (supports `q`, `language`, `sort`, `order`, `page`, `limit`) | 200 | 400 |
| GET | `/api/courses/:id` | Single course JSON object | 200 | 404 |
| GET | `/api/calculate` | A1 AITU GPA Calculator JSON result | 200 | 400 |

## Business Rule (R8)

Implemented in `services/courses.service.js`:
- **Unique Course Code:** Every course must have a unique `code` (checked case-insensitively, e.g., `WT1208`). Attempting to create a course with an existing code, or updating a course to use another course's code, throws a `ConflictError` in the service layer, which the central error handler maps to **`409 Conflict`** (rendering the form with the conflict message for HTML requests, or returning `{ "error": "Conflict", "message": "..." }` for JSON).

## Security & XSS Protection (R9)

- All user-provided values in EJS templates are rendered with `<%= %>` (HTML-escaped).
- `<%- %>` is used strictly for including `partials/header` and `partials/footer`.
- Tested by creating a course titled `<script>alert(1)</script>` and confirming it renders literally as text without executing JavaScript.

## Screenshots

### 1. Courses List with Search, Filter, Sort & Pagination
![Courses list with filters](screenshots/a2-list-filters.png)

### 2. Course Form with Validation Errors (400 / 409)
![Course form with errors](screenshots/a2-form-errors.png)

### 3. Course Details Page
![Course details](screenshots/a2-details.png)

### 4. 404 Not Found Page
![404 page](screenshots/a2-404.png)

### 5. XSS Escaping Test (`<script>alert(1)</script>`)
![XSS escaping test](screenshots/a2-xss-test.png)
