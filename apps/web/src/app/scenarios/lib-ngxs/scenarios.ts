import type { Scenario } from '../scenario';

const ROUTER_PLUGIN = { label: 'NGXS docs: Router plugin, new Navigate([...])', url: 'https://www.ngxs.io/plugins/router' };

export const scenarios: Scenario[] = [
  {
    id: 'X1',
    library: 'NGXS',
    path: 'ngxs-navigate',
    title: 'NGXS: dispatch the router plugin’s Navigate',
    description:
      'The control. The click handler calls store.dispatch(new Navigate([...])) from @ngxs/router-plugin; the plugin’s action handler calls router.navigate() synchronously.',
    links: [ROUTER_PLUGIN],
  },
  {
    id: 'X2',
    library: 'NGXS',
    path: 'ngxs-action-http-navigate',
    title: 'NGXS: async action handler → HTTP → ctx.dispatch(Navigate)',
    description:
      'The click dispatches SubmitOrder. Its @Action handler returns http.get(/api/slow, 300 ms).pipe(tap(patchState), mergeMap(() => ctx.dispatch(new Navigate([...])))), so the navigation is an action dispatched from inside another action’s HTTP response.',
    links: [
      { label: 'NGXS docs: State, async actions and dispatching actions from actions', url: 'https://www.ngxs.io/concepts/state' },
      { label: 'NGXS docs: Actions life cycle, mergeMap to ctx.dispatch()', url: 'https://www.ngxs.io/concepts/actions/actions-life-cycle' },
      ROUTER_PLUGIN,
    ],
  },
  {
    id: 'X3',
    library: 'NGXS',
    path: 'ngxs-dispatch-subscribe',
    title: 'NGXS: store.dispatch(...).subscribe(() => navigate)',
    description:
      'The click dispatches SaveDraft, whose handler is async and awaits firstValueFrom(http.get(/api/slow, 300 ms)). The component subscribes to the Observable dispatch() returns, which NGXS completes when the handler’s Promise resolves, and calls router.navigate() there.',
    links: [
      { label: 'NGXS docs: Actions life cycle, "fire and wait" with dispatch().subscribe()', url: 'https://www.ngxs.io/concepts/actions/actions-life-cycle' },
      { label: 'NGXS docs: State, async actions returning a Promise', url: 'https://www.ngxs.io/concepts/state' },
      { label: 'NGXS docs: Component events, dispatch(...).subscribe() in a click handler', url: 'https://www.ngxs.io/recipes/component-events-from-ngxs' },
    ],
  },
  {
    id: 'X4',
    library: 'NGXS',
    path: 'ngxs-action-successful',
    title: 'NGXS: a root Actions listener navigates on ofActionSuccessful',
    description:
      'The click only dispatches PlaceOrder, whose handler requests /api/slow (300 ms). A root service created by an environment initializer at app start listens with actions$.pipe(ofActionSuccessful(PlaceOrder)) and calls router.navigateByUrl() when the handler completes. The listener’s subscription is older than the click; the emission comes from the click’s HTTP response.',
    links: [
      { label: 'NGXS docs: Actions stream, a root RouteHandler and ofActionSuccessful', url: 'https://www.ngxs.io/concepts/actions/actions-stream' },
      { label: 'NGXS docs: Authentication recipe, navigate from the Actions stream', url: 'https://www.ngxs.io/recipes/authentication' },
    ],
  },
  {
    id: 'X5',
    library: 'NGXS',
    path: 'ngxs-search-debounced',
    title: 'NGXS: debounced search action → Navigate to ?q=',
    description:
      'Each keystroke dispatches a handler-less SearchOperators action. The component listens with actions$.pipe(ofActionDispatched(SearchOperators), map, debounceTime(300)) and dispatches Navigate([], { q }) from the router plugin. The results render from the URL. Same RxJS timer mechanism as 6a, behind the NGXS Actions stream.',
    instructions: 'Type a few letters quickly. A soft navigation should follow when you stop typing.',
    links: [
      { label: 'NGXS docs: Debouncing actions recipe', url: 'https://www.ngxs.io/recipes/debouncing-actions' },
      ROUTER_PLUGIN,
    ],
    test: { kind: 'search', perKey: false },
  },
];
