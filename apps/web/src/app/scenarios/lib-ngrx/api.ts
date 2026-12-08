import type { Express } from 'express';

/** What N4's search box searches. */
const NGRX_APIS = [
  'concatLatestFrom', 'createActionGroup', 'createEffect', 'createFeature', 'createReducer',
  'createSelector', 'eventGroup', 'injectDispatch', 'mapResponse', 'patchState', 'provideEffects',
  'provideState', 'provideStore', 'rxMethod', 'signalMethod', 'signalState', 'signalStore',
  'switchMap', 'tapResponse', 'withComputed', 'withEventHandlers', 'withHooks', 'withMethods',
  'withReducer', 'withState',
];

/** Endpoints this library's scenarios call, added to the Express server (dev and prod). */
export function registerApi(app: Express): void {
  /** N4: the search API behind the store's loadByQuery. Answers after 200 ms, like a real one. */
  app.get('/api/ngrx/search', (req, res) => {
    const q = String(req.query['q'] ?? '').toLowerCase();
    const results = NGRX_APIS.filter((api) => api.toLowerCase().includes(q));
    setTimeout(() => res.json(results), 200);
  });
}
