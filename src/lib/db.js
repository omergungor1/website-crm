import { Pool } from 'pg';

let pool;

export function getDbPool() {
  if (pool) return pool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'Missing DATABASE_URL in env. Set it to your Supabase Postgres connection string.'
    );
  }

  pool = new Pool({
    connectionString,
    // Supabase bağlantılarında genelde SSL gerekir; local için kapatabilirsiniz.
    ssl:
      process.env.PGSSLMODE === 'disable'
        ? false
        : {
            rejectUnauthorized: false,
          },
  });

  return pool;
}

export async function dbQuery(text, params) {
  const p = getDbPool();
  return p.query(text, params);
}

