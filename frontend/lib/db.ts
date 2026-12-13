import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { connection } from "next/server";

// Same SQLite file the Python collectors write. Override with STRATA_DB_PATH.
export const DB_PATH = process.env.STRATA_DB_PATH ?? path.join(process.cwd(), "..", "database", "strata.db");

function open(readOnly: boolean) {
  const db = new DatabaseSync(DB_PATH, { readOnly });
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}

/** Read query, evaluated per request (sync driver would otherwise freeze data into the prerender). */
export async function query<T>(sql: string, ...params: SQLInputValue[]): Promise<T[]> {
  await connection();
  const db = open(true);
  try {
    // node:sqlite rows have a null prototype, which React can't pass to Client Components: copy to plain objects
    return db.prepare(sql).all(...params).map((r) => ({ ...r })) as T[];
  } finally {
    db.close();
  }
}

/** Write inside one transaction. */
export function write<T>(fn: (db: DatabaseSync) => T): T {
  const db = open(false);
  try {
    db.exec("BEGIN");
    const out = fn(db);
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  } finally {
    db.close();
  }
}
