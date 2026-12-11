import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';
import { createApiApp } from '../server/app.ts';
import { bootstrapSuperAdminFromEnv, createDatabase } from '../server/db.ts';

/**
 * V28.2 — Vercel Serverless Function Entrypoint for `/api/*`.
 * Reuses the existing Express API (`server/app.ts`) without duplicating routes.
 *
 * Persistence Guard (V28.2 §3):
 * - Local SQLite (`./data/dau-chan-di-san.sqlite`) cannot persist writes on Vercel's read-only
 *   serverless filesystem, and `/tmp` is ephemeral (forbidden for real student accounts/progress).
 * - If deployed directly on Vercel without a writable persistent DATABASE_PATH or external
 *   persistent backend (`VITE_API_BASE_URL` / PostgreSQL `DATABASE_URL`), this handler returns
 *   explicit, safe JSON diagnostics on `/api/health` and `503 SERVICE_UNAVAILABLE` on mutating
 *   auth requests instead of silently losing student accounts or returning HTML.
 */

let cachedApp: Express | null = null;
let initErrorCode: string | null = null;

function isVercelReadOnlyWithoutPersistentDb(): boolean {
  const onVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  if (!onVercel) return false;
  const hasExternalPostgres = Boolean((process.env.DATABASE_URL ?? '').trim());
  const customDbPath = (process.env.DATABASE_PATH ?? '').trim();
  const isEphemeralTmp = customDbPath.startsWith('/tmp');
  return !hasExternalPostgres && (!customDbPath || isEphemeralTmp);
}

function getExpressApp(): Express | null {
  if (cachedApp) return cachedApp;
  if (isVercelReadOnlyWithoutPersistentDb()) {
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
                'Máy chủ chưa kết nối cơ sở dữ liệu bền vững trên Vercel. Vui lòng cấu hình biến môi trường kết nối Backend/Database (VITE_API_BASE_URL hoặc DATABASE_URL).',
            },
      ),
    );
    return;
  }

  app(req as Parameters<Express>[0], res as Parameters<Express>[1]);
}
