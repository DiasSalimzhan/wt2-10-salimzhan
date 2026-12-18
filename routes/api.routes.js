const express = require('express');
const router = express.Router();

const coursesController = require('../controllers/courses.controller');
const calculatorController = require('../controllers/calculator.controller');
const loadCourse = require('../middlewares/load-course');

router.get('/courses', coursesController.list);
router.get('/courses/:id', loadCourse, coursesController.show);
router.get('/calculate', calculatorController.apiCalculate);

module.exports = router;
