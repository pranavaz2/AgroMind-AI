const { execFileSync } = require('node:child_process');
const { Client } = require('pg');

const repairTargets = [
  {
    name: '20260514224500_add_notifications',
    tables: ['notification_tokens', 'notifications', 'farming_reminders'],
    types: ['NotificationType'],
  },
  {
    name: '20260514231500_add_community',
    tables: ['community_posts', 'community_comments', 'community_likes'],
    types: ['CommunityPostType'],
  },
  {
    name: '20260514233500_add_assistant_chat',
    tables: ['assistant_conversations', 'assistant_messages'],
    types: ['ChatRole'],
  },
];

function shouldUseSsl(connectionString) {
  return !/localhost|127\.0\.0\.1|sslmode=disable/i.test(connectionString);
}

async function databaseHasObjects(client, target) {
  const tables = await client.query(
    `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ANY($1)
    `,
    [target.tables]
  );

  const types = await client.query(
    `
      SELECT typname
      FROM pg_type
      WHERE typname = ANY($1)
    `,
    [target.types]
  );

  return (
    tables.rows.length === target.tables.length &&
    types.rows.length === target.types.length
  );
}

function markApplied(migrationName) {
  execFileSync('npx', ['prisma', 'migrate', 'resolve', '--applied', migrationName], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.log('DATABASE_URL is not set; skipping Prisma history repair.');
    return;
  }

  const client = new Client({
    connectionString: databaseUrl,
    ssl: shouldUseSsl(databaseUrl) ? { rejectUnauthorized: false } : undefined,
  });

  await client.connect();

  for (const target of repairTargets) {
    if (!(await databaseHasObjects(client, target))) {
      console.log(`Skipping ${target.name}; migration objects are not all present.`);
      continue;
    }

    try {
      console.log(`Marking ${target.name} as applied if needed...`);
      markApplied(target.name);
    } catch (error) {
      console.log(`Skipping ${target.name}; Prisma could not mark it as applied.`);
    }
  }

  await client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
