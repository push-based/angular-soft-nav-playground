import { Hono } from 'hono';
import { SCENARIOS } from '../app/scenarios/scenarios';
import { registerApi as routerApi } from '../app/scenarios/lib-router/api';
import { registerApi as timingApi } from '../app/scenarios/lib-timing/api';
import { registerApi as nativeObservableApi } from '../app/scenarios/lib-native-observable/api';
import { registerApi as angularApi } from '../app/scenarios/lib-angular/api';
import { registerApi as apolloApi } from '../app/scenarios/lib-apollo/api';
import { registerApi as ngrxApi } from '../app/scenarios/lib-ngrx/api';
import { registerApi as ngxsApi } from '../app/scenarios/lib-ngxs/api';
import { registerApi as rxAngularApi } from '../app/scenarios/lib-rx-angular/api';
import { registerApi as tanstackQueryApi } from '../app/scenarios/lib-tanstack-query/api';
import { sleep } from './state';

/**
 * The API the scenarios call. One Hono app for every runtime: src/server.ts serves it from Node
 * (the dev server and the matrix), src/worker.ts from Cloudflare Workers (the public demo).
 */
export const api = new Hono();

/**
 * A slow API for the scenarios that wait on HTTP. It answers after `?ms=` milliseconds (default
 * 300, at most 5000), so the response arrives in a later task than the click that asked for it.
 */
api.get('/api/slow', async (c) => {
  const ms = Math.min(Number(c.req.query('ms') ?? 300) || 0, 5000);
  await sleep(ms);
  return c.json({ ok: true, delayMs: ms, servedAt: new Date().toISOString() });
});

/**
 * A job status for the polling scenarios: `done` turns true once the clock passes `?readyAt=`
 * (milliseconds since the epoch). Stateless, so the client decides how long the job takes.
 */
api.get('/api/status', (c) => {
  const readyAt = Number(c.req.query('readyAt') ?? 0);
  return c.json({ done: Date.now() >= readyAt });
});

/** Every scenario, for tools/matrix.mjs. */
api.get('/api/scenarios', (c) => c.json(SCENARIOS));

// Endpoints of the library scenarios (scenarios/lib-*/api.ts).
routerApi(api);
timingApi(api);
nativeObservableApi(api);
angularApi(api);
apolloApi(api);
ngrxApi(api);
ngxsApi(api);
rxAngularApi(api);
tanstackQueryApi(api);
