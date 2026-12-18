const fs = require('node:fs/promises');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'courses.json');

let writeQueue = Promise.resolve();

async function ensureFile() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, '[]\n', 'utf8');
  }
}

async function readAll() {
  await ensureFile();
  const content = await fs.readFile(DATA_FILE, 'utf8');
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed)) {
    throw new Error('Corrupted courses.json format: expected an array');
  }
  return parsed;
}

function writeAll(courses) {
  const task = writeQueue.then(async () => {
    await ensureFile();
    await fs.writeFile(DATA_FILE, JSON.stringify(courses, null, 2) + '\n', 'utf8');
    return courses;
  });
  writeQueue = task.catch(() => {});
  return task;
}

async function findAll() {
  return readAll();
}

async function findById(id) {
  const courses = await readAll();
  return courses.find((course) => course.id === id) || null;
}

async function findByCode(code) {
  const courses = await readAll();
  const normalized = String(code).trim().toUpperCase();
  return courses.find((course) => course.code.toUpperCase() === normalized) || null;
}

async function create(course) {
  const courses = await readAll();
  courses.push(course);
  await writeAll(courses);
  return course;
}

async function update(id, updatedCourse) {
  const courses = await readAll();
  const index = courses.findIndex((course) => course.id === id);
  if (index === -1) return null;
  courses[index] = updatedCourse;
  await writeAll(courses);
  return updatedCourse;
}

async function remove(id) {
  const courses = await readAll();
  const index = courses.findIndex((course) => course.id === id);
  if (index === -1) return false;
  courses.splice(index, 1);
  await writeAll(courses);
  return true;
}

module.exports = {
  findAll,
  findById,
  findByCode,
  create,
  update,
  remove
};
