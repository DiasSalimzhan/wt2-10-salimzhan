const express = require('express');
const router = express.Router();
const repo = require('../models/courses.repository');
const { getBooksByTopic } = require('../services/openLibrary.client');

// GET /api/courses
router.get('/courses', async (req, res, next) => {
  try {
    const result = await repo.findAll(req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/courses/:id
router.get('/courses/:id', async (req, res, next) => {
  try {
    const course = await repo.findByIdWithEnrollments(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    if (req.query.include === 'external') {
      try {
        course.externalBooks = await getBooksByTopic(course.topic || course.title);
      } catch {
        course.externalBooks = null;
      }
    }
    res.json(course);
  } catch (err) {
    next(err);
  }
});

// POST /api/courses
router.post('/courses', async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (!data.recommended_book && data.topic) {
      try {
        const ext = await getBooksByTopic(data.topic);
        data.recommended_book = ext.books?.[0]?.title || null;
      } catch {
        data.recommended_book = null;
      }
    }
    const created = await repo.create(data);
    res.status(201).location(`/api/courses/${created.id}`).json(created);
  } catch (err) {
    next(err);
  }
});

// PUT /api/courses/:id
router.put('/courses/:id', async (req, res, next) => {
  try {
    const updated = await repo.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Course not found' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/courses/:id
router.delete('/courses/:id', async (req, res, next) => {
  try {
    const deleted = await repo.remove(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Course not found' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// GET /api/courses/:id/enrollments
router.get('/courses/:id/enrollments', async (req, res, next) => {
  try {
    const course = await repo.findByIdWithEnrollments(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    const rows = await repo.findEnrollmentsByCourse(req.params.id);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/courses/:id/enrollments (Transaction)
router.post('/courses/:id/enrollments', async (req, res, next) => {
  try {
    const enrollment = await repo.enrollStudentTx(req.params.id, req.body);
    res.status(201).json(enrollment);
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/enrollments
router.get('/reports/enrollments', async (req, res, next) => {
  try {
    const rows = await repo.getEnrollmentReport();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/external/books?q=javascript
router.get('/external/books', async (req, res, next) => {
  try {
    const data = await getBooksByTopic(req.query.q);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;