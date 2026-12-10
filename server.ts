import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createApiApp } from './server/app.ts';
import { bootstrapSuperAdminFromEnv, createDatabase } from './server/db.ts';

function readCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefixed = process.argv.find((arg) => arg.startsWith(`${flag}=`));
  return prefixed ? prefixed.slice(flag.length + 1) : undefined;
}

const PORT = Number(readCliArg('--port') ?? process.env.PORT ?? 3000);
const HOST = readCliArg('--host') ?? '0.0.0.0';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const db = createDatabase(process.env.DATABASE_PATH);
  bootstrapSuperAdminFromEnv(db);

  const app = createApiApp(db);

  // Serve V16.4 real visual assets directly from src/dauchandisan at /dauchandisan
  // so no 76MB binary duplication in public/ is needed in Git.
  const srcDauChanDir = path.resolve(process.cwd(), 'src/dauchandisan');
  if (fs.existsSync(srcDauChanDir)) {
    app.use('/dauchandisan', express.static(srcDauChanDir));
  }

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Application build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[Dấu Chân Di Sản] Server listening on http://${HOST}:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[Dấu Chân Di Sản] Failed to start server:', err);
  process.exit(1);
});
