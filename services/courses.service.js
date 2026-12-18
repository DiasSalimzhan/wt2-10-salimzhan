const crypto = require('node:crypto');
const coursesRepository = require('../models/courses.repository');
const { ConflictError, InvalidQueryError, NotFoundError } = require('../lib/errors');

const ALLOWED_LANGUAGES = ['en', 'ru', 'kz'];
const ALLOWED_SORT_FIELDS = ['code', 'title', 'credits', 'trimester', 'capacity', 'createdAt'];
const ALLOWED_ORDERS = ['asc', 'desc'];

const courseSchema = {
  code: {
    type: 'string',
    required: true,
    min: 4,
    max: 10,
    pattern: /^[A-Z]{2,4}\d{4}$/,
    patternMessage: 'code must match pattern like WT1208 (2-4 uppercase letters followed by 4 digits)'
  },
  title: {
    type: 'string',
    required: true,
    min: 3,
    max: 120
  },
  credits: {
    type: 'integer',
    required: true,
    min: 1,
    max: 10
  },
  trimester: {
    type: 'integer',
    required: true,
    min: 1,
    max: 12
  },
  language: {
    type: 'enum',
    required: true,
    values: ALLOWED_LANGUAGES
  },
  capacity: {
    type: 'integer',
    required: true,
    min: 5,
    max: 500
  }
};

function parseQueryOptions(rawQuery = {}) {
  const errors = {};
  const q = typeof rawQuery.q === 'string' ? rawQuery.q.trim() : '';
  const language = typeof rawQuery.language === 'string' ? rawQuery.language.trim() : '';
  const sort = typeof rawQuery.sort === 'string' ? rawQuery.sort.trim() : '';
  const order = typeof rawQuery.order === 'string' ? rawQuery.order.trim().toLowerCase() : '';

  if (language && !ALLOWED_LANGUAGES.includes(language)) {
    errors.language = `language must be one of: ${ALLOWED_LANGUAGES.join(', ')}`;
  }

  if (sort && !ALLOWED_SORT_FIELDS.includes(sort)) {
    errors.sort = `sort must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`;
  }

  if (order && !ALLOWED_ORDERS.includes(order)) {
    errors.order = `order must be one of: ${ALLOWED_ORDERS.join(', ')}`;
  }

  let page = null;
  let limit = null;

  if (rawQuery.page !== undefined && String(rawQuery.page).trim() !== '') {
    const parsedPage = Number(rawQuery.page);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      errors.page = 'page must be a positive integer';
    } else {
      page = parsedPage;
    }
  }

  if (rawQuery.limit !== undefined && String(rawQuery.limit).trim() !== '') {
    const parsedLimit = Number(rawQuery.limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      errors.limit = 'limit must be an integer between 1 and 50';
    } else {
      limit = parsedLimit;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new InvalidQueryError('Invalid query parameters', errors);
  }

  return {
    q,
    language,
    sort: sort || 'code',
    order: order || 'asc',
    page,
    limit
  };
}

async function listCourses(rawQuery = {}, { defaultLimit = null } = {}) {
  const options = parseQueryOptions(rawQuery);
  let courses = await coursesRepository.findAll();

  if (options.q) {
    const needle = options.q.toLowerCase();
    courses = courses.filter(
      (course) =>
        course.code.toLowerCase().includes(needle) ||
        course.title.toLowerCase().includes(needle)
    );
  }

  if (options.language) {
    courses = courses.filter((course) => course.language === options.language);
  }

  const direction = options.order === 'desc' ? -1 : 1;
  courses = [...courses].sort((a, b) => {
    const valA = a[options.sort];
    const valB = b[options.sort];

    if (typeof valA === 'number' && typeof valB === 'number') {
      return (valA - valB) * direction;
    }
    return String(valA).localeCompare(String(valB)) * direction;
  });

  const total = courses.length;
  const effectiveLimit = options.limit || defaultLimit;
  let pagination = null;

  if (effectiveLimit) {
    const totalPages = Math.max(1, Math.ceil(total / effectiveLimit));
    const currentPage = Math.min(options.page || 1, totalPages);
    const start = (currentPage - 1) * effectiveLimit;
    courses = courses.slice(start, start + effectiveLimit);
    pagination = {
      page: currentPage,
      limit: effectiveLimit,
      total,
      totalPages,
      hasPrev: currentPage > 1,
      hasNext: currentPage < totalPages
    };
  }

  return {
    items: courses,
    total,
    filters: {
      q: options.q,
      language: options.language,
      sort: rawQuery.sort ? options.sort : '',
      order: rawQuery.order ? options.order : '',
      limit: options.limit || defaultLimit || ''
    },
    pagination
  };
}

async function getCourseById(id) {
  const course = await coursesRepository.findById(id);
  if (!course) {
    throw new NotFoundError(`Course with id "${id}" not found`);
  }
  return course;
}

async function createCourse(data) {
  const normalizedCode = data.code.trim().toUpperCase();

  // Business rule (R8): course code must be unique across all courses
  const existing = await coursesRepository.findByCode(normalizedCode);
  if (existing) {
    throw new ConflictError(
      `A course with code "${normalizedCode}" already exists.`,
      { code: `Course code "${normalizedCode}" is already taken.` }
    );
  }

  const now = new Date().toISOString();
  const newCourse = {
    id: crypto.randomUUID(),
    code: normalizedCode,
    title: data.title.trim(),
    credits: data.credits,
    trimester: data.trimester,
    language: data.language,
    capacity: data.capacity,
    createdAt: now,
    updatedAt: now
  };

  return coursesRepository.create(newCourse);
}

async function updateCourse(id, data) {
  const current = await coursesRepository.findById(id);
  if (!current) {
    throw new NotFoundError(`Course with id "${id}" not found`);
  }

  const normalizedCode = data.code.trim().toUpperCase();

  // Business rule (R8): course code must remain unique when updating
  const existing = await coursesRepository.findByCode(normalizedCode);
  if (existing && existing.id !== id) {
    throw new ConflictError(
      `A course with code "${normalizedCode}" already exists.`,
      { code: `Course code "${normalizedCode}" is already used by another course.` }
    );
  }

  const updatedCourse = {
    ...current,
    code: normalizedCode,
    title: data.title.trim(),
    credits: data.credits,
    trimester: data.trimester,
    language: data.language,
    capacity: data.capacity,
    updatedAt: new Date().toISOString()
  };

  return coursesRepository.update(id, updatedCourse);
}

async function deleteCourse(id) {
  const deleted = await coursesRepository.remove(id);
  if (!deleted) {
    throw new NotFoundError(`Course with id "${id}" not found`);
  }
  return true;
}

module.exports = {
  ALLOWED_LANGUAGES,
  ALLOWED_SORT_FIELDS,
  ALLOWED_ORDERS,
  courseSchema,
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
};
