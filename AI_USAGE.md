# AI Usage Disclosure — Assignment 2

- **Tool used:** Gemini
- **How it was used:**
  - Assisted with planning the Express 5 MVC folder structure (`routes`, `controllers`, `services`, `models`, `middlewares`, `views`) according to the Assignment 2 specification for Variant 10 (University Course Platform).
  - Helped write boilerplate for the reusable `validate(schema)` middleware, central 4-parameter error handler, EJS views with escaped output (`<%= %>`), and `node:test` + `supertest` automated test suite.
  - Helped identify and fix two syntax quote typos in the A1 `lib/calculator.js` file so all A1 tests continue to pass.
- **Verification & ownership:**
  - All routes, middleware ordering, business rules (`409 Conflict` for duplicate course codes), XSS escaping, and automated tests (`npm test`) were reviewed, run, and verified locally.
