import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';
import { createApiApp } from '../server/app.ts';
import { bootstrapSuperAdminFromEnv, createDatabase } from '../server/db.ts';
import { createPostgresApiApp } from '../server/postgresApi.ts';

/**
 * V28.2 — Vercel Serverless Function Entrypoint for `/api/*`.
 * - If `DATABASE_URL` (Neon / Supabase PostgreSQL) is configured: runs `createPostgresApiApp`
 *   with persistent PostgreSQL storage (100% Vercel Serverless compatible).
 * - Locally (outside Vercel): runs the full Express + SQLite `createApiApp`.
 * - On Vercel without `DATABASE_URL`: returns structured `503 PERSISTENT_DB_REQUIRED` JSON
 *   (NEVER writes student accounts to ephemeral `/tmp`, NEVER returns HTML).
 */

let cachedApp: Express | null = null;
let initErrorCode: string | null = null;

function getExpressApp(): Express | null {
  if (cachedApp) return cachedApp;

  const pgUrl = (process.env.DATABASE_URL ?? '').trim();
  if (pgUrl) {
    try {
      cachedApp = createPostgresApiApp(pgUrl);
      return cachedApp;
    } catch {
      initErrorCode = 'POSTGRES_INIT_FAILED';
      return null;
    }
  }

  const onVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const customDbPath = (process.env.DATABASE_PATH ?? '').trim();
  if (onVercel && (!customDbPath || customDbPath.startsWith('/tmp'))) {
    initErrorCode = 'PERSISTENT_DB_REQUIRED';
    return null;
  }

  try {
    const db = createDatabase(process.env.DATABASE_PATH);
    bootstrapSuperAdminFromEnv(db);
    cachedApp = createApiApp(db);
    return cachedApp;
  } catch {
    initErrorCode = 'DB_INIT_FAILED';
    return null;
  }
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const app = getExpressApp();
  if (!app) {
    const url = req.url ?? '';
    const isHealth = url === '/api/health' || url.startsWith('/api/health?');
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify(
        isHealth
          ? {
              ok: false,
              service: 'dau-chan-di-san-api',
              api: 'available',
              database: {
                connected: false,
                engine: 'unconfigured',
                reason: initErrorCode ?? 'PERSISTENT_DB_REQUIRED',
              },
              environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'production',
            }
          : {
              ok: false,
              status: 'SERVICE_UNAVAILABLE',
              code: initErrorCode ?? 'PERSISTENT_DB_REQUIRED',
              message:
                'Máy chủ chưa kết nối cơ sở dữ liệu PostgreSQL (DATABASE_URL) trên Vercel. Vui lòng thêm Neon Postgres trong tab Storage của dự án Vercel.',
            },
      ),
    );
    return;
  }

  app(req as Parameters<Express>[0], res as Parameters<Express>[1]);
}
