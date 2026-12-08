import type { Scenario } from '../scenario';

const DOCS = 'https://github.com/ngrx/platform/blob/main/projects/www/src/app/pages/guide';

export const scenarios: Scenario[] = [
  {
    id: 'N1',
    library: 'NgRx',
    path: 'ngrx-rx-method-call',
    title: 'NgRx SignalStore: rxMethod called from the click',
    description:
      'The control for N2. The click handler calls a SignalStore rxMethod with the target URL. Its chain exhaustMaps a request to /api/slow (300 ms) and navigates in tapResponse’s next.',
    links: [
      { label: 'NgRx docs: rxMethod, handling API calls with tapResponse (source)', url: `${DOCS}/signals/rxjs-integration.md` },
      { label: 'NgRx docs: SignalStore reactive methods (source)', url: `${DOCS}/signals/signal-store/index.md` },
    ],
  },
  {
    id: 'N2',
    library: 'NgRx',
    path: 'ngrx-rx-method-signal',
    title: 'NgRx SignalStore: rxMethod fed by a state signal',
    description:
      'The same store and chain as N1, but the component calls the rxMethod once with the store’s target signal, and the click only patchState()s the target. rxMethod watches the signal with an Angular effect(), so the request starts when change detection runs that effect, not in the click.',
    links: [
      { label: 'NgRx docs: rxMethod fed by a signal, loadBookById(selectedBookId) (source)', url: `${DOCS}/signals/rxjs-integration.md` },
      { label: 'NgRx docs: SignalStore loadByQuery(store.filter.query) (source)', url: `${DOCS}/signals/signal-store/index.md` },
    ],
  },
  {
    id: 'N3',
    library: 'NgRx',
    path: 'ngrx-signal-store-poll',
    title: 'NgRx SignalStore: a poll started in withHooks onInit',
    description:
      'A component-level SignalStore starts polling in withHooks({ onInit }) by feeding its checkStatus rxMethod an interval(1000), so the poll runs before any click. The click only patches the pending payment into state; a later tick checks /api/status and navigates once the 1.5 s job is done.',
    links: [
      { label: 'NgRx docs: withHooks onInit starting an interval (source)', url: `${DOCS}/signals/signal-store/lifecycle-hooks.md` },
      { label: 'NgRx docs: rxMethod fed by interval(2_000) (source)', url: `${DOCS}/signals/rxjs-integration.md` },
    ],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: 'N4',
    library: 'NgRx',
    path: 'ngrx-signal-store-search',
    title: 'NgRx SignalStore: debounced search synced to the URL',
    description:
      'The docs’ BookSearchStore: the input calls updateQuery(), and loadByQuery, an rxMethod fed by the query signal, runs debounceTime(300) → distinctUntilChanged() → switchMap(search API). Added, as a real search page would: after the debounce it writes ?q= with router.navigate(). The results render from the store when /api/ngrx/search answers (200 ms). Unlike 6a, each keystroke reaches the debounce through an effect().',
    instructions: 'Type a few letters quickly. A soft navigation should follow when you stop typing.',
    links: [
      { label: 'NgRx docs: SignalStore loadByQuery with debounceTime(300) (source)', url: `${DOCS}/signals/signal-store/index.md` },
      { label: 'NgRx docs: rxMethod fed by a signal (source)', url: `${DOCS}/signals/rxjs-integration.md` },
    ],
    test: { kind: 'search', perKey: false },
  },
  {
    id: 'N5',
    library: 'NgRx',
    path: 'ngrx-signal-store-events',
    title: 'NgRx SignalStore Events: event handler navigates',
    description:
      'The Events plugin: the click dispatches saveClicked with injectDispatch(). A withEventHandlers handler exhaustMaps a request to /api/slow (300 ms) and maps the response to savedSuccess with mapResponse; a second handler navigates on savedSuccess. withReducer tracks a saving flag that isn’t rendered.',
    links: [
      { label: 'NgRx docs: Events plugin, eventGroup / withReducer / withEventHandlers / injectDispatch (source)', url: `${DOCS}/signals/signal-store/events.md` },
    ],
  },
  {
    id: 'N6',
    library: 'NgRx',
    path: 'ngrx-effects-login',
    title: 'NgRx Effects: login, then navigate on success',
    description:
      'Classic Store and Effects, registered with provideEffects() on the route. The click dispatches Login; login$ exhaustMaps a request to /api/slow (300 ms) and maps it to Login Success; the non-dispatching loginSuccess$ effect navigates to the return URL.',
    links: [
      { label: 'NgRx docs: the login$ effect (source)', url: `${DOCS}/effects/index.md` },
      { label: 'NgRx docs: non-dispatching effects “to log or navigate” (source)', url: `${DOCS}/effects/lifecycle.md` },
      { label: 'NgRx example app: AuthEffects login$ and loginSuccess$ navigate', url: 'https://github.com/ngrx/platform/blob/main/projects/example-app/src/app/auth/effects/auth.effects.ts' },
    ],
  },
];
