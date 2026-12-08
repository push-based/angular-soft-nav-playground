import type { Scenario } from '../scenario';

const DOCS = 'https://www.rx-angular.io/docs';

export const scenarios: Scenario[] = [
  {
    id: 'R1',
    library: 'RxAngular',
    path: 'rx-angular-actions-effects',
    title: 'RxAngular: rxActions channel → rxEffects navigates',
    description:
      'The control. The click dispatches a declared rxActions channel (actions.go(page)); rxEffects registers actions.go$ with a side effect that calls router.navigate(). All synchronous in the click.',
    links: [
      { label: 'RxAngular docs: How to manage actions (rxActions)', url: `${DOCS}/packages/state/how-to/manage-actions` },
      { label: 'RxAngular docs: rxEffects register(source$, sideEffect)', url: `${DOCS}/packages/state/reference/rx-effects` },
      { label: 'RxAngular docs: reactive discipline, navigation as an rxEffects side effect', url: `${DOCS}/concepts/rxstate-discipline-and-effects` },
    ],
  },
  {
    id: 'R2',
    library: 'RxAngular',
    path: 'rx-angular-actions-http',
    title: 'RxAngular: rxActions on-binder with exhaustMap(HTTP) → navigate',
    description:
      'The click dispatches actions.save(page). The on<Key> binder actions.onSave(save$ => save$.pipe(exhaustMap(() => http.get(/api/slow, 300 ms))), sideEffect) calls router.navigate() when the response arrives, like the docs’ login example.',
    links: [
      { label: 'RxAngular docs: How to manage actions, the on shorthand with exhaustMap', url: `${DOCS}/packages/state/how-to/manage-actions` },
      { label: 'RxAngular docs: rxActions reference, onKey binder', url: `${DOCS}/packages/state/reference/rx-actions` },
    ],
  },
  {
    id: 'R3',
    library: 'RxAngular',
    path: 'rx-angular-connect-http',
    title: 'RxAngular: rxState connects an HTTP source → state drives navigation',
    description:
      'The click dispatches actions.load(page). rxState() connects load$.pipe(switchMap(() => http.get(/api/slow, 300 ms))) into the `order` key, and rxEffects registers state.select(\'order\') with a side effect that calls router.navigate(). The navigation reacts to the state change on RxState’s default queueScheduler.',
    links: [
      { label: 'RxAngular docs: Get started with rxState, connect an HTTP source', url: `${DOCS}/packages/state/how-to/getting-started` },
      { label: 'RxAngular docs: rxState reference, connect and select', url: `${DOCS}/packages/state/reference/rx-state` },
      { label: 'RxAngular docs: RxState configuration, default queueScheduler', url: `${DOCS}/packages/state/reference/rx-state-config` },
    ],
  },
  {
    id: 'R4',
    library: 'RxAngular',
    path: 'rx-angular-connect-poll',
    title: 'RxAngular: rxState connects a poll that was already running',
    description:
      'rxState() connects interval(1000) from the moment the scenario renders. The click only connects a pending payment into state; a later tick reads it with withLatestFrom(select(\'pending\')), checks /api/status and writes `confirmed`, and an rxEffects effect calls router.navigate(). The component-scoped counterpart of 5b and 5d.',
    links: [
      { label: 'RxAngular docs: RxState class, connect(\'timer\', interval(250))', url: `${DOCS}/packages/state/reference/rx-state-class` },
      { label: 'RxAngular docs: How to manage side effects, register(interval(2000), refresh)', url: `${DOCS}/packages/state/how-to/manage-effects` },
      { label: 'RxAngular docs: rxEffects is the tool for polling', url: `${DOCS}/packages/state/reference/rx-effects` },
    ],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
];
