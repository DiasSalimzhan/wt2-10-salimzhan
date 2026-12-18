const { calculateGpa } = require('../lib/calculator');
const { validateCoursesInput } = require('../lib/validate');
const { readHistory, appendCalculation } = require('../lib/storage');
const { ValidationError } = require('../lib/errors');

const DEFAULT_ROWS = [
  { name: 'Web Technologies 2', credits: 5, percentage: 95 },
  { name: 'Computational Mathematics', credits: 4, percentage: 88 },
  { name: 'Computer Architecture', credits: 5, percentage: 91 }
];

async function showCalculator(req, res) {
  const history = await readHistory();
  const hasQueryInput =
    req.query.courseName !== undefined ||
    req.query.name !== undefined ||
    req.query.credits !== undefined ||
    req.query.percentage !== undefined;

  if (!hasQueryInput) {
    return res.status(200).render('calculator', {
      title: 'AITU GPA Calculator',
      courses: DEFAULT_ROWS,
      result: null,
      errors: {},
      history: history.slice(0, 10)
    });
  }

  const validation = validateCoursesInput(req.query);
  if (!validation.ok) {
    return res.status(400).render('calculator', {
      title: 'AITU GPA Calculator — Validation Error',
      courses: validation.values.courses.length ? validation.values.courses : DEFAULT_ROWS,
      result: null,
      errors: validation.errors,
      history: history.slice(0, 10)
    });
  }

  const result = calculateGpa(validation.values.courses);
  await appendCalculation({ courses: validation.values.courses }, result);
  const updatedHistory = await readHistory();

  return res.status(200).render('calculator', {
    title: 'AITU GPA Calculator — Result',
    courses: validation.values.courses,
    result,
    errors: {},
    history: updatedHistory.slice(0, 10)
  });
}

async function postCalculate(req, res) {
  const history = await readHistory();
  const validation = validateCoursesInput(req.body || {});

  if (!validation.ok) {
    return res.status(400).render('calculator', {
      title: 'AITU GPA Calculator — Validation Error',
      courses: validation.values.courses.length ? validation.values.courses : DEFAULT_ROWS,
      result: null,
      errors: validation.errors,
      history: history.slice(0, 10)
    });
  }

  const result = calculateGpa(validation.values.courses);
  await appendCalculation({ courses: validation.values.courses }, result);
  const updatedHistory = await readHistory();

  return res.status(200).render('calculator', {
    title: 'AITU GPA Calculator — Result',
    courses: validation.values.courses,
    result,
    errors: {},
    history: updatedHistory.slice(0, 10)
  });
}

async function apiCalculate(req, res) {
  const validation = validateCoursesInput(req.query || {});
  if (!validation.ok) {
    throw new ValidationError('Invalid calculator input', validation.errors);
  }

  const result = calculateGpa(validation.values.courses);
  const record = await appendCalculation({ courses: validation.values.courses }, result);

  return res.status(200).json({
    input: record.input,
    result: record.result,
    calculatedAt: record.createdAt
  });
}

module.exports = {
  showCalculator,
  postCalculate,
  apiCalculate
};
