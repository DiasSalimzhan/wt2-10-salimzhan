const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const request = require('supertest');

const app = require('../app');
const validate = require('../middlewares/validate');
const { courseSchema } = require('../services/courses.service');

const COURSES_FILE = path.join(__dirname, '..', 'data', 'courses.json');
const HISTORY_FILE = path.join(__dirname, '..', 'data', 'history.json');

describe('A2 Express Architecture — JSON API, CRUD & Validator Tests', () => {
  let coursesBackup;
  let historyBackup;

  before(async () => {
    coursesBackup = await fs.readFile(COURSES_FILE, 'utf8');
    historyBackup = await fs.readFile(HISTORY_FILE, 'utf8');
  });

  after(async () => {
    await fs.writeFile(COURSES_FILE, coursesBackup, 'utf8');
    await fs.writeFile(HISTORY_FILE, historyBackup, 'utf8');
  });

  it('GET /api/courses returns 200 and a JSON array with at least 8 seed courses', async () => {
    const res = await request(app).get('/api/courses');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length >= 8);
  });

  it('GET /api/courses supports case-insensitive search (q), enum filter (language), and sort', async () => {
    const res = await request(app).get('/api/courses?q=kazakh&language=kz&sort=credits&order=desc');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length >= 1);
    assert.ok(res.body.every((c) => c.language === 'kz'));
  });

  it('GET /api/courses returns 400 JSON for invalid sort or order values', async () => {
    const res = await request(app).get('/api/courses?sort=unknownField&order=sideways');
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'ValidationError');
    assert.ok(res.body.details.sort);
    assert.ok(res.body.details.order);
  });

  it('GET /api/courses/:id returns 200 for an existing course and 404 JSON for unknown id', async () => {
    const okRes = await request(app).get('/api/courses/a1b2c3d4-1001-4a01-9001-000000000001');
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.code, 'WT1208');

    const missingRes = await request(app).get('/api/courses/does-not-exist-id');
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.body.error, 'NotFound');
    assert.ok(missingRes.body.message);
  });

  it('GET /api/calculate returns 200 with GPA result and 400 on invalid input', async () => {
    const okRes = await request(app).get('/api/calculate?name=WT1208&credits=5&percentage=96');
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.result.gpa, 4);
    assert.equal(okRes.body.result.courses[0].letter, 'A');

    const badRes = await request(app).get('/api/calculate?name=A&credits=99&percentage=150');
    assert.equal(badRes.status, 400);
    assert.equal(badRes.body.error, 'ValidationError');
  });

  it('validate(schema) middleware collects multiple field errors and passes ValidationError to next()', () => {
    const middleware = validate(courseSchema);
    const req = {
      body: {
        code: 'bad',
        title: 'Hi',
        credits: '15',
        trimester: '0',
        language: 'de',
        capacity: '2'
      }
    };
    let capturedErr = null;
    middleware(req, {}, (err) => {
      capturedErr = err;
    });

    assert.ok(capturedErr);
    assert.equal(capturedErr.code, 'VALIDATION_ERROR');
    assert.ok(capturedErr.details.code);
    assert.ok(capturedErr.details.title);
    assert.ok(capturedErr.details.credits);
    assert.ok(capturedErr.details.trimester);
    assert.ok(capturedErr.details.language);
    assert.ok(capturedErr.details.capacity);
  });

  it('POST /courses enforces unique course code business rule (409 Conflict) and XSS escaping on create', async () => {
    // 1. Duplicate code -> 409 Conflict
    const dupRes = await request(app)
      .post('/courses')
      .type('form')
      .send({
        code: 'WT1208',
        title: 'Duplicate Course Test',
        credits: 5,
        trimester: 5,
        language: 'en',
        capacity: 50
      });
    assert.equal(dupRes.status, 409);
    assert.match(dupRes.text, /already taken/i);

    // 2. Create with <script> tag -> 303 redirect, and details page escapes <script>
    const createRes = await request(app)
      .post('/courses')
      .type('form')
      .send({
        code: 'XSS9999',
        title: '<script>alert(1)</script>',
        credits: 3,
        trimester: 4,
        language: 'en',
        capacity: 30
      });
    assert.equal(createRes.status, 303);
    assert.match(createRes.headers.location, /^\/courses\/[a-f0-9-]+\?msg=created$/);

    const showRes = await request(app).get(createRes.headers.location);
    assert.equal(showRes.status, 200);
    assert.ok(showRes.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(!showRes.text.includes('<script>alert(1)</script>'));
  });

  it('GET /courses supports pagination (?page=&limit=) and preserves filter links', async () => {
    const res = await request(app).get('/courses?language=en&page=1&limit=2');
    assert.equal(res.status, 200);
    assert.match(res.text, /Page 1 of/);
    assert.match(res.text, /language=en&amp;limit=2&amp;page=2/);
  });
});
