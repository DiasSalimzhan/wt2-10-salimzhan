# WT2 — Assignment 1: University Course Platform (AITU GPA Calculator)

- **Student:** Dias Salimzhan
- **Group:** SE-2522
- **Variant:** 10 — University Course Platform GPA calculator

## Overview
A plain Node.js HTTP web service (built without Express or external runtime dependencies) implementing the AITU credit-weighted GPA calculator. It supports HTML form submissions (`POST /calculate`), a JSON REST endpoint (`GET /api/calculate`), server-side validation, asynchronous JSON file persistence, CSV export, and unit testing with `node:test`.

## Project Structure
```text
wt2-10-salimzhan/
├── server.js               # HTTP server, routing table, request logging
├── lib/
│   ├── calculator.js       # Pure AITU GPA calculation logic
│   ├── validate.js         # Server-side input validation
│   ├── storage.js          # Async JSON file persistence with write queue
│   └── http-utils.js       # Stream body reader, query parser, HTML/JSON helpers
├── public/
│   ├── index.html          # Responsive GPA calculation form
│   └── style.css           # Stylesheet
├── tests/
│   └── calculator.test.js  # Unit tests using node:test and node:assert
├── screenshots/
│   ├── form.png            # Main GPA calculation form
│   ├── result.png          # Calculation result page
│   ├── error-400.png       # 400 validation error response
│   └── postman.png         # Postman API response
├── data/
│   └── history.json        # Stored calculation history (auto-created)
├── AI_USAGE.md
└── README.md