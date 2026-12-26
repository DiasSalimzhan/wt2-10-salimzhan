# AI Usage Disclosure — Assignment 2

- **Tool used:** Gemini
- **How it was used:**
  - Assisted with planning the Express 5 MVC folder structure (`routes`, `controllers`, `services`, `models`, `middlewares`, `views`) according to the Assignment 2 specification for Variant 10 (University Course Platform).
  - Helped write boilerplate for the reusable `validate(schema)` middleware, central 4-parameter error handler, EJS views with escaped output (`<%= %>`), and `node:test` + `supertest` automated test suite.
  - Helped identify and fix two syntax quote typos in the A1 `lib/calculator.js` file so all A1 tests continue to pass.
- **Verification & ownership:**
  - All routes, middleware ordering, business rules (`409 Conflict` for duplicate course codes), XSS escaping, and automated tests (`npm test`) were reviewed, run, and verified locally.

# AI Usage Disclosure — Assignment 3 (PostgreSQL & External API Integration)

- **Tool used:** Gemini
- **How it was used:**
  - Assisted with designing the 3-table PostgreSQL ER diagram (`students`, `courses`, `enrollments`), `CHECK` / `UNIQUE` constraints, indexes, and `ON DELETE` rules for Variant 10 (University Course Platform).
  - Helped write boilerplate for `db/pool.js`, `db/setup.js`, parameterized SQL queries, the `SELECT ... FOR UPDATE` enrollment transaction, and the `GROUP BY` aggregate report query in `models/courses.repository.js`.
  - Helped implement `services/openLibrary.client.js` (native `fetch` with `AbortSignal.timeout(5000)`, HTTP error mapping for `400/404/502/504`, and 10-minute in-memory caching).
  - Assisted with updating `middlewares/error-handler.js` to map PostgreSQL error codes (`23505`, `23503`, `23514`, `22P02`), setting up PostgreSQL via Homebrew on macOS, and drafting the updated `README.md`.
- **Verification & ownership:**
  - All SQL scripts (`db/schema.sql`, `db/seed.sql`), environment configuration (`.env`), API endpoints, error handling, and documentation were reviewed, run, and verified locally on macOS.