const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function runSetup() {
  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');

    console.log('Running schema.sql...');
    await pool.query(schemaSql);
    console.log('Running seed.sql...');
    await pool.query(seedSql);
    console.log('Database setup completed successfully!');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runSetup();