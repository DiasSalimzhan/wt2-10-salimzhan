const coursesService = require('../services/courses.service');

const FLASH_MESSAGES = {
  created: 'Course created successfully.',
  updated: 'Course updated successfully.',
  deleted: 'Course deleted successfully.'
};

function buildPageUrl(filters, page) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.language) params.set('language', filters.language);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.order) params.set('order', filters.order);
  if (filters.limit) params.set('limit', String(filters.limit));
  params.set('page', String(page));
  return `/courses?${params.toString()}`;
}

async function list(req, res) {
  const isApi = req.originalUrl.startsWith('/api/');
  const result = await coursesService.listCourses(req.query, {
    defaultLimit: isApi ? null : 5
  });

  if (isApi) {
    res.setHeader('X-Total-Count', String(result.total));
    return res.status(200).json(result.items);
  }

  const flash = req.query.msg ? FLASH_MESSAGES[req.query.msg] || '' : '';

  return res.status(200).render('courses/list', {
    title: 'Courses Catalog',
    courses: result.items,
    total: result.total,
    filters: result.filters,
    pagination: result.pagination,
    buildPageUrl,
    flash
  });
}

function showNewForm(req, res) {
  return res.status(200).render('courses/form', {
    title: 'Add New Course',
    mode: 'create',
    action: '/courses',
    values: {
      code: '',
      title: '',
      credits: '',
      trimester: '',
      language: 'en',
      capacity: ''
    },
    errors: {}
  });
}

async function create(req, res) {
  const created = await coursesService.createCourse(req.validatedBody);
  return res.redirect(303, `/courses/${created.id}?msg=created`);
}

function show(req, res) {
  const course = res.locals.course;
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(200).json(course);
  }

  const flash = req.query.msg ? FLASH_MESSAGES[req.query.msg] || '' : '';
  return res.status(200).render('courses/show', {
    title: `${course.code} — ${course.title}`,
    course,
    flash
  });
}

function showEditForm(req, res) {
  const course = res.locals.course;
  return res.status(200).render('courses/form', {
    title: `Edit ${course.code}`,
    mode: 'edit',
    action: `/courses/${course.id}`,
    values: course,
    errors: {}
  });
}

async function update(req, res) {
  const updated = await coursesService.updateCourse(req.course.id, req.validatedBody);
  return res.redirect(303, `/courses/${updated.id}?msg=updated`);
}

async function remove(req, res) {
  await coursesService.deleteCourse(req.course.id);
  return res.redirect(303, '/courses?msg=deleted');
}

module.exports = {
  list,
  showNewForm,
  create,
  show,
  showEditForm,
  update,
  remove
};
