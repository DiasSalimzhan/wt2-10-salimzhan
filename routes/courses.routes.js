const express = require('express');
const router = express.Router();

const coursesController = require('../controllers/courses.controller');
const { courseSchema } = require('../services/courses.service');
const validate = require('../middlewares/validate');
const loadCourse = require('../middlewares/load-course');

router.get('/', coursesController.list);
router.get('/new', coursesController.showNewForm);
router.post('/', validate(courseSchema), coursesController.create);
router.get('/:id', loadCourse, coursesController.show);
router.get('/:id/edit', loadCourse, coursesController.showEditForm);
router.post('/:id', loadCourse, validate(courseSchema), coursesController.update);
router.post('/:id/delete', loadCourse, coursesController.remove);

module.exports = router;
