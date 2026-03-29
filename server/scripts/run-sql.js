const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const targetDir = process.argv[2];

if (!targetDir) {
  console.error('Usage: node scripts/run-sql.js <directory>');
  process.exit(1);
}

const absoluteDir = path.join(__dirname, '..', targetDir);

if (!fs.existsSync(absoluteDir)) {
  console.error(`Directory not found: ${absoluteDir}`);
  process.exit(1);
}

const files = fs
  .readdirSync(absoluteDir)
  .filter((file) => file.endsWith('.sql'))
  .sort();

if (files.length === 0) {
  console.log('No .sql files found.');
  process.exit(0);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const shouldTrack = targetDir.includes('migrations');

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      run_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function getAppliedMigrations(client) {
  const { rows } = await client.query('SELECT filename FROM schema_migrations');
  return new Set(rows.map((row) => row.filename));
}

async function run() {
  const client = await pool.connect();
  try {
    let applied = new Set();

    if (shouldTrack) {
      await ensureMigrationsTable(client);
      applied = await getAppliedMigrations(client);
    }

    for (const file of files) {
      if (shouldTrack && applied.has(file)) {
        console.log(`Skipping ${file} (already applied)`);
        continue;
      }

      const fullPath = path.join(absoluteDir, file);
      const sql = fs.readFileSync(fullPath, 'utf8');
      console.log(`Running ${file}...`);
      await client.query(sql);

      if (shouldTrack) {
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      }
    }

    console.log('Done.');
  } catch (err) {
    console.error('Error running SQL files:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
