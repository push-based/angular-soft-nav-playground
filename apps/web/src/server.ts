import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { SCENARIOS } from './app/scenarios/scenarios';
import { registerApi as routerApi } from './app/scenarios/lib-router/api';
import { registerApi as timingApi } from './app/scenarios/lib-timing/api';
import { registerApi as nativeObservableApi } from './app/scenarios/lib-native-observable/api';
import { registerApi as angularApi } from './app/scenarios/lib-angular/api';
import { registerApi as apolloApi } from './app/scenarios/lib-apollo/api';
import { registerApi as ngrxApi } from './app/scenarios/lib-ngrx/api';
import { registerApi as ngxsApi } from './app/scenarios/lib-ngxs/api';
import { registerApi as rxAngularApi } from './app/scenarios/lib-rx-angular/api';
import { registerApi as tanstackQueryApi } from './app/scenarios/lib-tanstack-query/api';


const browserDistFolder = join(import.meta.dirname, '../client');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * A slow API for the scenarios that wait on HTTP. It answers after `?ms=` milliseconds (default
 * 300, at most 5000), so the response arrives in a later task than the click that asked for it.
 */
app.get('/api/slow', (req, res) => {
  const ms = Math.min(Number(req.query['ms'] ?? 300) || 0, 5000);
  setTimeout(() => res.json({ ok: true, delayMs: ms, servedAt: new Date().toISOString() }), ms);
});

/**
 * A job status for the polling scenarios: `done` turns true once the clock passes `?readyAt=`
 * (milliseconds since the epoch). Stateless, so the client decides how long the job takes.
 */
app.get('/api/status', (req, res) => {
  const readyAt = Number(req.query['readyAt'] ?? 0);
  res.json({ done: Date.now() >= readyAt });
});

/** Every scenario, for tools/matrix.mjs. */
app.get('/api/scenarios', (_req, res) => {
  res.json(SCENARIOS);
});

// Endpoints of the library scenarios (scenarios/lib-*/api.ts).
routerApi(app);
timingApi(app);
nativeObservableApi(app);
angularApi(app);
apolloApi(app);
ngrxApi(app);
ngxsApi(app);
rxAngularApi(app);
tanstackQueryApi(app);

/**
 * Serve static files from the browser build.
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler the dev server (`vite`) sends requests to, so routes added above work in dev too.
 */
export const reqHandler = createNodeRequestHandler(app);
