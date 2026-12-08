import { AngularAppEngine, createRequestHandler } from '@angular/ssr';
import { isMainModule } from '@angular/ssr/node';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { api } from './api/api';

/**
 * The Node server: `npm start`, the matrix (tools/matrix.mjs) and, through `reqHandler`, the dev
 * server. The public demo runs the same API on Cloudflare Workers instead (src/worker.ts).
 */
const browserDistFolder = join(import.meta.dirname, '../client');

const app = new Hono();
const angularApp = new AngularAppEngine();

app.route('/', api);

/**
 * Files from the browser build: URLs with an extension only. Page URLs go to Angular below, which
 * serves the prerendered pages and renders the rest. The dev server has no build; Vite serves the
 * files there.
 */
if (existsSync(browserDistFolder)) {
  const files = serveStatic({
    root: browserDistFolder,
    onFound: (_path, c) => c.header('Cache-Control', 'public, max-age=31536000'),
  });
  app.use('*', (c, next) => (/\.[^/]+$/.test(c.req.path) ? files(c, next) : next()));
}

/** Every other request: the Angular app. */
app.all('*', async (c) => (await angularApp.handle(c.req.raw)) ?? c.notFound());

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = Number(process.env['PORT'] || 4000);
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Node server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler the dev server (`vite`) sends requests to, so the API works in dev too.
 */
export const reqHandler = createRequestHandler(app.fetch);
