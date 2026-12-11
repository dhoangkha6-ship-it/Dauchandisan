import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { createAdminRouter } from './adminRoutes.ts';
import { createAdminAccessControlRouter } from './accessControlRoutes.ts';
import { createAuthRouter } from './authRoutes.ts';
import { createCharacterRouter } from './characterRoutes.ts';
import { createHeritageGameplayRouter } from './heritageGameplayRoutes.ts';
import { createHueMapRouter } from './hueMapRoutes.ts';
import { createLibraryRouter } from './libraryRoutes.ts';
import { createPassportRouter } from './passportRoutes.ts';
import { createPlatformRouter } from './platformRoutes.ts';
import { createSchoolRouter } from './schoolRoutes.ts';
import { createTeacherRouter } from './teacherRoutes.ts';
import { createCurriculumRouter } from './curriculumRoutes.ts';
import { createEconomyRouter } from './economyRoutes.ts';
import { createGradeAccessRouter } from './gradeAccessRoutes.ts';
import { createSocialRouter } from './socialRoutes.ts';
import { createArenaRouter } from './arenaRoutes.ts';
import { SlidingWindowRateLimiter } from './security.ts';

export interface CreateApiAppOptions {
  loginMaxAttempts?: number;
  loginWindowMs?: number;
  registerMaxAttempts?: number;
  registerWindowMs?: number;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isSameOriginHeader(headerValue: string, expectedHost: string): boolean {
  try {
    const parsed = new URL(headerValue);
    return parsed.host.toLowerCase() === expectedHost.toLowerCase();
  } catch {
    return false;
  }
}

export function createApiApp(db: DatabaseSync, options: CreateApiAppOptions = {}): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Secure CORS support for split frontend/backend deployments (CORS_ALLOWED_ORIGINS / APP_BASE_URL)
    const originHeader = req.headers.origin;
    if (originHeader && req.path.startsWith('/api/')) {
      const allowedList = [
        process.env.APP_BASE_URL ?? '',
        ...(process.env.CORS_ALLOWED_ORIGINS ?? '').split(','),
      ]
        .map((s) => s.trim().replace(/\/+$/, ''))
        .filter(Boolean);
      const normalizedOrigin = originHeader.trim().replace(/\/+$/, '');
      if (allowedList.includes(normalizedOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', originHeader);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,Accept');
        res.setHeader('Vary', 'Origin');
        if (req.method.toUpperCase() === 'OPTIONS') {
          res.status(204).end();
          return;
        }
      }
    }

    // Same-origin CSRF safeguard for cookie-authenticated mutating API calls
    if (
      req.path.startsWith('/api/') &&
      MUTATING_METHODS.has(req.method.toUpperCase()) &&
      !req.headers.authorization &&
      typeof req.headers.cookie === 'string' &&
      req.headers.cookie.includes('dcds_session=')
    ) {
      const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
      const origin = req.headers.origin;
      const referer = req.headers.referer;
      if (host) {
        if (origin && !isSameOriginHeader(origin, host)) {
          res.status(403).json({
            ok: false,
            code: 'CSRF_ORIGIN_MISMATCH',
            message: 'Yêu cầu không hợp lệ do nguồn gốc truy cập không khớp.',
          });
          return;
        }
        if (!origin && referer && !isSameOriginHeader(referer, host)) {
          res.status(403).json({
            ok: false,
            code: 'CSRF_REFERER_MISMATCH',
            message: 'Yêu cầu không hợp lệ do nguồn gốc truy cập không khớp.',
          });
          return;
        }
      }
    }

    next();
  });

  const loginLimiter = new SlidingWindowRateLimiter(
    options.loginMaxAttempts ?? 8,
    options.loginWindowMs ?? 15 * 60 * 1000,
  );
  const registerLimiter = new SlidingWindowRateLimiter(
    options.registerMaxAttempts ?? 12,
    options.registerWindowMs ?? 15 * 60 * 1000,
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    let dbConnected = false;
    try {
      const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
      dbConnected = row?.ok === 1;
    } catch {
      dbConnected = false;
    }
    res.status(dbConnected ? 200 : 503).json({
      ok: dbConnected,
      service: 'dau-chan-di-san-api',
      api: 'available',
      database: {
        connected: dbConnected,
        engine: 'sqlite',
      },
      environment: process.env.NODE_ENV || 'development',
    });
  });

  app.use('/api/auth', createAuthRouter(db, loginLimiter, registerLimiter));
  app.use('/api/character', createCharacterRouter(db));
  app.use('/api/school', createSchoolRouter(db));
  app.use('/api/library', createLibraryRouter(db));
  app.use('/api/passport', createPassportRouter(db));
  app.use('/api/maps/hue', createHueMapRouter(db));
  app.use('/api/heritage', createHeritageGameplayRouter(db));
  app.use('/api/curriculum', createCurriculumRouter(db));
  app.use('/api/grade-access', createGradeAccessRouter(db));
  app.use('/api/social', createSocialRouter(db));
  app.use('/api/economy', createEconomyRouter(db));
  app.use('/api/arena', createArenaRouter(db));
  app.use('/api/teacher', createTeacherRouter(db));
  app.use('/api/platform', createPlatformRouter(db));
  app.use('/api/admin', createAdminRouter(db));
  app.use('/api/admin', createAdminAccessControlRouter(db));

  // API 404 fallback so unknown /api/* paths always return structured JSON
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, message: 'Không tìm thấy endpoint API.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[API Error]', err instanceof Error ? err.message : 'Unexpected error');
    res.status(500).json({
      ok: false,
      message: 'Hệ thống máy chủ gặp sự cố tạm thời. Vui lòng thử lại sau.',
    });
  });

  return app;
}
