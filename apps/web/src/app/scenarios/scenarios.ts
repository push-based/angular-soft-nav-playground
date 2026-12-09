import { scenarios as angular } from './lib-angular/scenarios';
import { scenarios as apollo } from './lib-apollo/scenarios';
import { scenarios as ngrx } from './lib-ngrx/scenarios';
import { scenarios as ngxs } from './lib-ngxs/scenarios';
import { scenarios as rxAngular } from './lib-rx-angular/scenarios';
import { scenarios as tanstackQuery } from './lib-tanstack-query/scenarios';
import { scenarios as router } from './lib-router/scenarios';
import { scenarios as timing } from './lib-timing/scenarios';
import { scenarios as nativeObservable } from './lib-native-observable/scenarios';
import type { Scenario } from './scenario';

export type { Scenario } from './scenario';

/** The first scenarios: the router's own paths, RxJS timing, and the first library cases. */
const CORE: Scenario[] = [
  {
    id: '0',
    library: 'Angular Router',
    path: 'router-link',
    title: 'Plain routerLink',
    description:
      'The baseline. A routerLink click on eager routes: the router changes the URL and renders the next page from the click itself.',
  },
  {
    id: '1',
    library: 'Angular Router',
    path: 'lazy-route',
    title: 'routerLink to lazy routes',
    description:
      'Each page is a loadComponent route with its own chunk, so a dynamic import() runs between the click and the render. The first visit to a page fetches its chunk; later visits reuse it.',
  },
  {
    id: '2',
    library: 'Angular Router',
    path: 'navigate-call',
    title: 'router.navigate() in a click handler',
    description: 'Buttons, not links. The (click) handler calls router.navigate() directly.',
  },
  {
    id: '3',
    library: 'Angular Router',
    path: 'http-then-navigate',
    title: 'Click → HTTP → navigate',
    description:
      'Like saving a form, then redirecting. The click requests /api/slow (300 ms) with HttpClient, and the subscribe callback calls router.navigate().',
  },
  {
    id: '4a',
    library: 'Angular Router',
    path: 'guard',
    title: 'Async guard with HTTP',
    description:
      'routerLink to pages behind a canActivate guard that requests /api/slow (300 ms). With the default urlUpdateStrategy, the URL changes only after the guard passes.',
  },
  {
    id: '4b',
    library: 'Angular Router',
    path: 'resolver',
    title: 'Resolver with HTTP',
    description:
      'routerLink to pages with a resolver that requests /api/slow (300 ms). The page renders with the resolved data, after the URL changes.',
  },
  {
    id: '5a',
    library: 'RxJS',
    path: 'polling-click',
    dir: 'polling',
    title: 'Polling started by the click',
    description:
      'The click starts timer(0, 500) → GET /api/status → first(done) → router.navigate(). The job takes 1.5 s, so the navigation runs from a later tick of an interval the click created.',
    links: [
      { label: 'RxJS docs: timer(0, period)', url: 'https://rxjs.dev/api/index/function/timer' },
    ],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: '5b',
    library: 'RxJS',
    path: 'polling-background',
    dir: 'polling',
    title: 'Polling that was already running',
    description:
      'An app-wide interval(1000) poll, started at bootstrap like a notifications or order-status service. The click only records what it waits for; a later tick of the poll checks /api/status and navigates.',
    links: [
      { label: 'TanStack Query Angular: polling with refetchInterval', url: 'https://tanstack.com/query/latest/docs/framework/angular/guides/polling' },
      { label: 'Apollo Angular: pollInterval', url: 'https://the-guild.dev/graphql/apollo-angular/docs/data/queries' },
    ],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: '5c',
    library: 'NgRx',
    path: 'polling-click-ngrx',
    dir: 'polling-ngrx',
    title: 'NgRx: an effect polls after the click',
    description:
      'The click dispatches Pay. An effect polls with timer(0, 500) + switchMap + first(done) and dispatches Confirmed; another effect navigates.',
    links: [
      { label: 'Tim Deschryver: Polling with a NgRx Effect', url: 'https://timdeschryver.dev/blog/polling-with-a-ngrx-effect' },
    ],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: '5d',
    library: 'NgRx',
    path: 'polling-background-ngrx',
    dir: 'polling-ngrx',
    title: 'NgRx: a poll started on ROOT_EFFECTS_INIT',
    description:
      'The click dispatches Requested, which the reducer stores. A root effect that started polling on ROOT_EFFECTS_INIT reads it with concatLatestFrom, checks /api/status and dispatches Confirmed; another effect navigates.',
    links: [
      { label: 'NgRx docs: effects lifecycle, ROOT_EFFECTS_INIT (source)', url: 'https://github.com/ngrx/platform/blob/main/projects/www/src/app/pages/guide/effects/lifecycle.md' },
      { label: 'NgRx docs: SignalStore rxMethod fed by interval (source)', url: 'https://github.com/ngrx/platform/blob/main/projects/www/src/app/pages/guide/signals/rxjs-integration.md' },
    ],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: '6a',
    library: 'RxJS',
    path: 'search-debounced',
    dir: 'search',
    title: 'Search synced to the URL, debounced',
    description:
      'Keystrokes go through debounceTime(300) and distinctUntilChanged(), then router.navigate([], { queryParams: { q } }). The results render from the URL. RxJS runs the debounce timer on setInterval and reuses it, so the emission descends from the first keystroke of a burst.',
    instructions: 'Type a few letters quickly. A soft navigation should follow when you stop typing.',
    links: [
      { label: 'Angular Tour of Heroes: debounced hero search (v17, archived)', url: 'https://v17.angular.io/tutorial/tour-of-heroes/toh-pt6' },
      { label: 'NgRx docs: SignalStore rxMethod with debounceTime(300) (source)', url: 'https://github.com/ngrx/platform/blob/main/projects/www/src/app/pages/guide/signals/signal-store/index.md' },
      { label: 'NgRx docs: testing a debounced search effect (source)', url: 'https://github.com/ngrx/platform/blob/main/projects/www/src/app/pages/guide/effects/testing.md' },
      { label: 'Angular docs: router.navigate([], { queryParams })', url: 'https://angular.dev/guide/routing/read-route-state' },
      { label: 'RxJS source: AsyncAction runs on setInterval and reuses it', url: 'https://github.com/ReactiveX/rxjs/blob/7.x/src/internal/scheduler/AsyncAction.ts' },
      { label: 'RxJS source: debounceTime', url: 'https://github.com/ReactiveX/rxjs/blob/7.x/src/internal/operators/debounceTime.ts' },
    ],
    test: { kind: 'search', perKey: false },
  },
  {
    id: '6b',
    library: 'RxJS',
    path: 'search-every-key',
    dir: 'search',
    title: 'Search synced to the URL, every keystroke',
    description: 'The control for 6a: the same search box, navigating on every keystroke without debounceTime.',
    instructions: 'Type a few letters. Each keystroke should add a soft navigation.',
    links: [
      { label: 'Angular docs: router.navigate([], { queryParams })', url: 'https://angular.dev/guide/routing/read-route-state' },
    ],
    test: { kind: 'search', perKey: true },
  },
  {
    id: '7a',
    library: 'RxJS',
    path: 'render-raf',
    dir: 'scheduled',
    title: 'Page renders on animationFrameScheduler',
    description:
      'routerLink navigation, but the page content arrives through observeOn(animationFrameScheduler): the router inserts an empty element and the text renders in a later animation frame.',
    links: [
      { label: 'RxJS docs: observeOn(animationFrameScheduler)', url: 'https://rxjs.dev/api/operators/observeOn' },
      { label: 'RxJS docs: animationFrameScheduler', url: 'https://rxjs.dev/api/index/const/animationFrameScheduler' },
    ],
  },
  {
    id: '7b',
    library: 'RxAngular',
    path: 'render-rx-let',
    dir: 'scheduled',
    title: 'RxAngular: page renders with rxLet',
    description:
      "routerLink navigation, but the page content renders through rxLet with RxAngular's default normal strategy, from its concurrent scheduler's MessageChannel task queue.",
    links: [
      { label: 'RxAngular docs: rxLet', url: 'https://www.rx-angular.io/docs/packages/template/reference/rx-let' },
      { label: 'RxAngular docs: concurrent strategies', url: 'https://www.rx-angular.io/docs/packages/cdk/reference/concurrent-strategies' },
      { label: 'RxAngular source: the MessageChannel scheduler', url: 'https://github.com/rx-angular/rx-angular/blob/main/libs/cdk/internals/scheduler/src/lib/scheduler.ts' },
    ],
  },
  {
    id: '7c',
    library: 'RxAngular',
    path: 'render-rx-let-busy',
    dir: 'scheduled',
    title: 'RxAngular: rxLet with a busy scheduler',
    description:
      "As 7b, with a live ticker that re-renders through rxLet every 50 ms, like a dashboard with live data. RxAngular's scheduler is already working when the click happens, so the page may render in a task the click didn't start.",
    links: [
      { label: 'RxAngular docs: rxLet', url: 'https://www.rx-angular.io/docs/packages/template/reference/rx-let' },
      { label: 'RxAngular docs: concurrent strategies', url: 'https://www.rx-angular.io/docs/packages/cdk/reference/concurrent-strategies' },
      { label: 'RxAngular source: the MessageChannel scheduler', url: 'https://github.com/rx-angular/rx-angular/blob/main/libs/cdk/internals/scheduler/src/lib/scheduler.ts' },
    ],
  },
];

/** Every scenario, in the order they're meant to be run. */
/** Sets `dir` where the scenario doesn't set its own. */
const inDir = (dir: string) => (s: Scenario): Scenario => ({ dir, ...s });

export const SCENARIOS: Scenario[] = [
  // The core scenarios each have a folder named after their path, unless they set `dir`.
  ...CORE.map((s) => inDir(s.path)(s)),
  ...router.map(inDir('lib-router')),
  ...timing.map(inDir('lib-timing')),
  ...nativeObservable.map(inDir('lib-native-observable')),
  ...angular.map(inDir('lib-angular')),
  ...ngrx.map(inDir('lib-ngrx')),
  ...ngxs.map(inDir('lib-ngxs')),
  ...rxAngular.map(inDir('lib-rx-angular')),
  ...tanstackQuery.map(inDir('lib-tanstack-query')),
  ...apollo.map(inDir('lib-apollo')),
];

export function scenario(path: string): Scenario {
  const found = SCENARIOS.find((s) => s.path === path);
  if (!found) throw new Error(`No scenario at ${path}`);
  return found;
}
