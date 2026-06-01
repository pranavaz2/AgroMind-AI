const { Client } = require('pg');
require('dotenv').config();

function shouldUseSsl(connectionString) {
  return !/localhost|127\.0\.0\.1|sslmode=disable/i.test(connectionString);
}

async function main() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.log('DATABASE_URL is not set; skipping database inspection.');
    return;
  }

  const client = new Client({
    connectionString,
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : undefined,
  });

  await client.connect();

  const tables = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `);

  const types = await client.query(`
    SELECT t.typname AS type_name, string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) AS enum_values
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    GROUP BY t.typname
    ORDER BY t.typname
  `);

  const migrations = await client.query(`
    SELECT migration_name, started_at, finished_at, rolled_back_at
    FROM _prisma_migrations
    ORDER BY started_at
  `);

  console.log('=== DB SCHEMA DIAGNOSTIC ===');
  console.log('Tables in DB:', tables.rows.map((row) => row.table_name));
  console.log('Enums in DB:');
  for (const row of types.rows) {
    console.log(`- ${row.type_name}: [${row.enum_values}]`);
  }
  console.log('Prisma migrations history:');

  for (const row of migrations.rows) {
    const status = row.rolled_back_at
      ? `rolled_back_at=${row.rolled_back_at}`
      : row.finished_at
        ? `finished_at=${row.finished_at}`
        : 'finished_at=FAILED/IN_PROGRESS';

    console.log(`- ${row.migration_name}: started_at=${row.started_at}, ${status}`);
  }

  await client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
