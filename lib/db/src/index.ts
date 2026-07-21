import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

let _pool: ReturnType<typeof Pool> | null = null;
let _db: ReturnType<typeof drizzle> | null = null;

export function hasDb(): boolean {
  return !!process.env.DATABASE_URL;
}

function ensureDb() {
  if (_db) return;
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be set. Did you forget to provision a database?",
    );
  }
  _pool = new Pool({ connectionString: process.env.DATABASE_URL });
  _db = drizzle(_pool, { schema });
}

export function getPool() {
  ensureDb();
  return _pool!;
}

export function getDb() {
  ensureDb();
  return _db!;
}

// Backward-compatible direct exports (throw on access if no DATABASE_URL)
export const pool = new Proxy({} as ReturnType<typeof Pool>, {
  get(_, prop) {
    return (getPool() as any)[prop];
  },
});

export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_, prop) {
    return (getDb() as any)[prop];
  },
});

export * from "./schema";
