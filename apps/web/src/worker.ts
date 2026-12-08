import { Hono } from 'hono';
import { api } from './api/api';

/**
 * The public demo on Cloudflare Workers (wrangler.jsonc). Static assets answer first: the
 * prerendered pages and the browser build. The Worker gets the API, which runs first, and the
 * page URLs that have no prerendered file.
 */
interface Env {
  ASSETS: { fetch(input: Request | URL | string): Promise<Response> };
}

const app = new Hono<{ Bindings: Env }>();

app.route('/', api);

/**
 * Pages the build doesn't prerender (RenderMode.Client in the server routes) get the client-side
 * shell, index.csr.html, written by tools/cloudflare.mjs. Missing files stay 404s.
 */
app.get('*', async (c) => {
  if (/\.[^/]+$/.test(c.req.path)) return c.notFound();
  const shell = await c.env.ASSETS.fetch(new URL('/index.csr.html', c.req.url));
  return new Response(shell.body, { status: shell.ok ? 200 : shell.status, headers: shell.headers });
});

export default app;
