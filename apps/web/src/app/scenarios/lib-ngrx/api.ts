import type { Hono } from 'hono';
import { sleep } from '../../../api/state';

/** What N4's search box searches. */
const NGRX_APIS = [
  'concatLatestFrom', 'createActionGroup', 'createEffect', 'createFeature', 'createReducer',
  'createSelector', 'eventGroup', 'injectDispatch', 'mapResponse', 'patchState', 'provideEffects',
  'provideState', 'provideStore', 'rxMethod', 'signalMethod', 'signalState', 'signalStore',
  'switchMap', 'tapResponse', 'withComputed', 'withEventHandlers', 'withHooks', 'withMethods',
  'withReducer', 'withState',
];

/** Endpoints this library's scenarios call, added to the API (src/api/api.ts). */
export function registerApi(api: Hono): void {
  /** N4: the search API behind the store's loadByQuery. Answers after 200 ms, like a real one. */
  api.get('/api/ngrx/search', async (c) => {
    const q = (c.req.query('q') ?? '').toLowerCase();
    const results = NGRX_APIS.filter((name) => name.toLowerCase().includes(q));
    await sleep(200);
    return c.json(results);
  });
}
