const coursesService = require('../services/courses.service');

async function loadCourse(req, res, next) {
  const course = await coursesService.getCourseById(req.params.id);
  req.course = course;
  res.locals.course = course;
  next();
}

module.exports = loadCourse;
