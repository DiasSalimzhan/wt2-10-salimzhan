const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

let writeQueue = Promise.resolve();

async function ensureStorage() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(HISTORY_FILE);
  } catch {
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  }
}

async function readHistory() {
  await ensureStorage();
  const content = await fs.readFile(HISTORY_FILE, 'utf8');
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed)) {
    throw new Error('Corrupted history format: expected an array');
  }
  return parsed;
}

function appendCalculation(input, result) {
  const task = writeQueue.then(async () => {
    const history = await readHistory();
    const record = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString()
    };
    history.unshift(record);
    await fs.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2) + '\n', 'utf8');
    return record;
  });

  writeQueue = task.catch(() => {});
  return task;
}

function clearHistory() {
  const task = writeQueue.then(async () => {
    await ensureStorage();
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  });

  writeQueue = task.catch(() => {});
  return task;
}

module.exports = { readHistory, appendCalculation, clearHistory };