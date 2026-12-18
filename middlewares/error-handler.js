const STATUS_MAP = {
  VALIDATION_ERROR: 400,
  INVALID_QUERY: 400,
  NOT_FOUND: 404,
  CONFLICT: 409
};

const ERROR_LABEL_MAP = {
  400: 'ValidationError',
  404: 'NotFound',
  409: 'Conflict',
  500: 'InternalServerError'
};

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || STATUS_MAP[err.code] || 500;
  const isApi = req.originalUrl.startsWith('/api/');

  if (status >= 500) {
    console.error(err.stack || err);
  }

  const publicMessage =
    status >= 500 ? 'An unexpected server error occurred. Please try again later.' : err.message;

  if (isApi) {
    const payload = {
      error: ERROR_LABEL_MAP[status] || 'Error',
      message: publicMessage
    };
    if (err.details && status < 500) {
      payload.details = err.details;
    }
    return res.status(status).json(payload);
  }

  // Re-render course form with entered values and error messages on 400 / 409 POST failures
  const isCourseFormPost =
    req.method === 'POST' &&
    (req.baseUrl === '/courses' || req.originalUrl.startsWith('/courses')) &&
    (status === 400 || status === 409);

  if (isCourseFormPost) {
    const isEdit = Boolean(req.course);
    return res.status(status).render('courses/form', {
      title: isEdit ? `Edit ${req.course.code}` : 'Add New Course',
      mode: isEdit ? 'edit' : 'create',
      action: isEdit ? `/courses/${req.course.id}` : '/courses',
      values: {
        id: req.course ? req.course.id : undefined,
        code: req.body?.code ?? '',
        title: req.body?.title ?? '',
        credits: req.body?.credits ?? '',
        trimester: req.body?.trimester ?? '',
        language: req.body?.language ?? '',
        capacity: req.body?.capacity ?? ''
      },
      errors: err.details || { form: publicMessage }
    });
  }

  return res.status(status).render('error', {
    title: `${status} Error`,
    status,
    message: publicMessage,
    details: status < 500 ? err.details : null
  });
}

module.exports = errorHandler;
