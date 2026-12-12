const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { calculateGpa } = require('./lib/calculator');
const { validateCoursesInput } = require('./lib/validate');
const { readHistory, appendCalculation, clearHistory } = require('./lib/storage');
const { sendHtml, sendJson, readBody, parseQuery } = require('./lib/http-utils');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getStandingBadgeClass(gpa) {
  if (gpa >= 3.5) return 'badge-green';
  if (gpa >= 2.0) return 'badge-yellow';
  return 'badge-red';
}

function renderLayout(title, contentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header>
    <div class="header-inner">
      <h1>University Course Platform — AITU GPA Calculator</h1>
      <nav>
        <a href="/">Calculator</a>
        <a href="/about">About</a>
        <a href="/api/history">History JSON</a>
      </nav>
    </div>
  </header>
  <main>
    ${contentHtml}
  </main>
  <footer>
    Dias Salimzhan · Student ID: 254959 · Variant 10 (University Course Platform)
  </footer>
</body>
</html>`;
}

function renderFormWithErrors(courses, errors) {
  const errorItems = Object.values(errors)
    .map((msg) => `<li>${escapeHtml(msg)}</li>`)
    .join('');

  const rowsHtml = courses
    .map((c, index) => {
      const n = index + 1;
      return `
        <div class="course-row">
          <div class="field">
            <label for="courseName-${n}">Course Title</label>
            <input id="courseName-${n}" name="courseName" type="text" required minlength="2" maxlength="80" value="${escapeHtml(c.name)}">
          </div>
          <div class="field">
            <label for="credits-${n}">Credits (1–10)</label>
            <input id="credits-${n}" name="credits" type="number" required min="1" max="10" step="1" value="${escapeHtml(c.credits)}">
          </div>
          <div class="field">
            <label for="percentage-${n}">Percentage (0–100)</label>
            <input id="percentage-${n}" name="percentage" type="number" required min="0" max="100" step="0.01" value="${escapeHtml(c.percentage)}">
          </div>
        </div>`;
    })
    .join('');

  return renderLayout(
    'Validation Error — AITU GPA Calculator',
    `
    <section class="card">
      <h2>Please Fix the Validation Errors</h2>
      <div class="error-box">
        <strong>Submission failed:</strong>
        <ul>${errorItems}</ul>
      </div>
      <form action="/calculate" method="POST">
        ${rowsHtml}
        <div class="actions">
          <a href="/" class="btn btn-secondary">Reset Form</a>
          <button type="submit" class="btn-primary">Recalculate GPA</button>
        </div>
      </form>
    </section>
    `
  );
}

function renderResultPage(result, history) {
  const badgeClass = getStandingBadgeClass(result.gpa);
  const courseRows = result.courses
    .map(
      (c) => `
      <tr>
        <td>${escapeHtml(c.name)}</td>
        <td>${c.credits}</td>
        <td>${c.percentage}%</td>
        <td><strong>${escapeHtml(c.letter)}</strong></td>
        <td>${c.points.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const recentItems = history
    .slice(0, 10)
    .map(
      (item) => `
      <li>
        <strong>GPA ${item.result.gpa.toFixed(2)}</strong> (${escapeHtml(item.result.standing)}) —
        ${item.result.totalCredits} credits ·
        <small>${escapeHtml(item.createdAt)}</small>
      </li>`
    )
    .join('');

  return renderLayout(
    'GPA Result — AITU GPA Calculator',
    `
    <section class="card">
      <h2>Calculation Result</h2>
      <p><strong>Credit-Weighted GPA:</strong> ${result.gpa.toFixed(2)} / 4.00 (Total Credits: ${result.totalCredits})</p>
      <div class="badge ${badgeClass}">${escapeHtml(result.standing)}</div>

      <table>
        <thead>
          <tr>
            <th>Course</th>
            <th>Credits</th>
            <th>Percentage</th>
            <th>Letter</th>
            <th>GPA Points</th>
          </tr>
        </thead>
        <tbody>
          ${courseRows}
        </tbody>
      </table>

      <div class="actions">
        <a href="/" class="btn btn-primary">Calculate Again</a>
        <a href="/api/history.csv" class="btn btn-secondary">Download History CSV</a>
      </div>
    </section>

    <section class="card">
      <h2>Last 10 Calculations</h2>
      ${recentItems ? `<ul>${recentItems}</ul>` : '<p>No previous records.</p>'}
    </section>
    `
  );
}

async function handleGetHome(req, res) {
  const html = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  sendHtml(res, 200, html);
}

async function handleGetCss(req, res) {
  const css = await fs.readFile(path.join(PUBLIC_DIR, 'style.css'), 'utf8');
  res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
  res.end(css);
}

async function handlePostCalculate(req, res) {
  let rawBody;
  try {
    rawBody = await readBody(req);
  } catch (err) {
    if (err.statusCode === 413) {
      return sendHtml(
        res,
        413,
        renderLayout('413 Payload Too Large', '<section class="card"><h2>413 Payload Too Large</h2><p>Request body exceeds 10 KB limit.</p><a href="/" class="btn btn-primary">Back</a></section>')
      );
    }
    throw err;
  }

  const validation = validateCoursesInput(rawBody);
  if (!validation.ok) {
    return sendHtml(res, 400, renderFormWithErrors(validation.values.courses, validation.errors));
  }

  const result = calculateGpa(validation.values.courses);
  await appendCalculation({ courses: validation.values.courses }, result);
  const history = await readHistory();
  return sendHtml(res, 200, renderResultPage(result, history));
}

async function handleApiCalculate(req, res, urlObj) {
  const rawQuery = parseQuery(urlObj);
  const validation = validateCoursesInput(rawQuery);

  if (!validation.ok) {
    return sendJson(res, 400, {
      error: 'ValidationError',
      details: validation.errors
    });
  }

  const result = calculateGpa(validation.values.courses);
  const record = await appendCalculation({ courses: validation.values.courses }, result);

  return sendJson(res, 200, {
    input: record.input,
    result: record.result,
    calculatedAt: record.createdAt
  });
}

async function handleApiGetHistory(req, res, urlObj) {
  const limitParam = urlObj.searchParams.get('limit');
  let limit = 20;

  if (limitParam !== null) {
    if (limitParam.trim() === '' || Number.isNaN(Number(limitParam))) {
      return sendJson(res, 400, { error: 'ValidationError', details: { limit: 'limit must be an integer between 1 and 100' } });
    }
    limit = Number(limitParam);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return sendJson(res, 400, { error: 'ValidationError', details: { limit: 'limit must be an integer between 1 and 100' } });
    }
  }

  const history = await readHistory();
  return sendJson(res, 200, history.slice(0, limit));
}

async function handleApiDeleteHistory(req, res) {
  await clearHistory();
  res.writeHead(204);
  res.end();
}

async function handleApiHistoryCsv(req, res) {
  const history = await readHistory();
  const lines = ['id,createdAt,totalCredits,gpa,standing'];
  for (const item of history) {
    lines.push(
      `"${item.id}","${item.createdAt}",${item.result.totalCredits},${item.result.gpa},"${item.result.standing.replace(/"/g, '""')}"`
    );
  }
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="history.csv"'
  });
  res.end(lines.join('\n'));
}

async function handleGetAbout(req, res) {
  const html = renderLayout(
    'About — Variant 10',
    `
    <section class="card">
      <h2>Student & Project Information</h2>
      <p><strong>Student Name:</strong> Dias Salimzhan</p>
      <p><strong>Student ID:</strong> 254959</p>
      <p><strong>Group:</strong> SE-2522</p>
      <p><strong>Variant:</strong> Variant 10 — University Course Platform</p>
      <p><strong>Description:</strong> Plain Node.js HTTP server implementing the AITU credit-weighted GPA calculator with server-side validation, JSON persistence, and unit tests.</p>
    </section>
    `
  );
  sendHtml(res, 200, html);
}

const routes = new Map([
  ['GET /', handleGetHome],
  ['GET /style.css', handleGetCss],
  ['POST /calculate', handlePostCalculate],
  ['GET /api/calculate', handleApiCalculate],
  ['GET /api/history', handleApiGetHistory],
  ['DELETE /api/history', handleApiDeleteHistory],
  ['GET /api/history.csv', handleApiHistoryCsv],
  ['GET /about', handleGetAbout]
]);

const server = http.createServer(async (req, res) => {
  const start = process.hrtime.bigint();
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
  });

  try {
    const routeKey = `${req.method} ${pathname}`;
    const handler = routes.get(routeKey);

    if (handler) {
      await handler(req, res, urlObj);
      return;
    }

    const allowedMethods = [];
    for (const key of routes.keys()) {
      const [method, routePath] = key.split(' ');
      if (routePath === pathname) {
        allowedMethods.push(method);
      }
    }

    if (allowedMethods.length > 0) {
      res.setHeader('Allow', allowedMethods.join(', '));
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 405, { error: 'MethodNotAllowed', allowed: allowedMethods });
      }
      return sendHtml(
        res,
        405,
        renderLayout('405 Method Not Allowed', `<section class="card"><h2>405 Method Not Allowed</h2><p>Allowed: ${allowedMethods.join(', ')}</p></section>`)
      );
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'NotFound', message: 'Endpoint not found' });
    }
    return sendHtml(
      res,
      404,
      renderLayout('404 Not Found', '<section class="card"><h2>404 Page Not Found</h2><a href="/" class="btn btn-primary">Go Home</a></section>')
    );
  } catch (err) {
    console.error('Internal Server Error:', err);
    if (!res.headersSent) {
      if (pathname.startsWith('/api/')) {
        sendJson(res, 500, { error: 'InternalServerError', message: 'Something went wrong on the server' });
      } else {
        sendHtml(
          res,
          500,
          renderLayout('500 Server Error', '<section class="card"><h2>500 Internal Server Error</h2><p>Please try again later.</p></section>')
        );
      }
    }
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});