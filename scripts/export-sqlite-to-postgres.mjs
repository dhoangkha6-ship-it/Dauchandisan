import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Read-only safe exporter: reads existing local SQLite database and emits idempotent
 * PostgreSQL INSERT statements (`ON CONFLICT DO NOTHING`) without modifying or resetting SQLite.
 * Usage: node scripts/export-sqlite-to-postgres.mjs [sqlitePath] [outputSqlPath]
 */
const sqlitePath = process.argv[2] ?? path.resolve(process.cwd(), 'data', 'dau-chan-di-san.sqlite');
const outPath = process.argv[3] ?? path.resolve(process.cwd(), 'data', 'postgres_export.sql');

if (!fs.existsSync(sqlitePath)) {
  console.error(`SQLite database not found at: ${sqlitePath}`);
  process.exit(1);
}

const TABLES = [
  'users',
  'user_roles',
  'characters',
  'passports',
  'user_stamps',
  'user_wallets',
  'user_inventory',
  'system_settings',
];

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

const db = new DatabaseSync(sqlitePath, { readOnly: true });
const lines = ['-- Generated read-only SQLite -> PostgreSQL migration dump', 'BEGIN;'];

for (const table of TABLES) {
  const exists = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(table);
  if (!exists) continue;
  const rows = db.prepare(`SELECT * FROM ${table}`).all();
  for (const row of rows) {
    const cols = Object.keys(row);
    const vals = cols.map((c) => sqlLiteral(row[c]));
    lines.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')}) ON CONFLICT DO NOTHING;`);
  }
}

lines.push('COMMIT;');
db.close();
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
console.log(`Exported ${lines.length - 3} rows safely to ${outPath}`);
