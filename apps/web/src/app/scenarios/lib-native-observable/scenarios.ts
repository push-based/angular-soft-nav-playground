import type { Scenario } from '../scenario';

const LIBRARY = 'Native Observable';
const SPEC = 'https://wicg.github.io/observable/';
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/API';

const spec = (method: string) => ({
  label: `WICG Observable spec: ${method}`,
  url: `${SPEC}#dom-observable-${method.replace(/\W/g, '').toLowerCase()}`,
});
const mdn = (method: string, page = method) => ({
  label: `MDN: Observable.${method}`,
  url: `${MDN}/Observable/${page}`,
});
const WHEN = { label: 'MDN: EventTarget.when()', url: `${MDN}/EventTarget/when` };
const WHEN_SPEC = { label: 'WICG Observable spec: when()', url: `${SPEC}#dom-eventtarget-when` };
const CONSTRUCTOR = { label: 'MDN: Observable() constructor', url: `${MDN}/Observable/Observable` };
const SUBSCRIBER = { label: 'WICG Observable spec: the Subscriber interface', url: `${SPEC}#subscriber-api` };
const CHROME_STATUS = {
  label: 'Chrome Platform Status: Observable API, shipped in 135',
  url: 'https://chromestatus.com/feature/5154593776599040',
};
const NAVIGATE_QUERY_PARAMS = {
  label: 'Angular docs: router.navigate([], { queryParams })',
  url: 'https://angular.dev/guide/routing/read-route-state',
};

export const scenarios: Scenario[] = [
  {
    id: 'NO1',
    library: LIBRARY,
    path: 'native-when-click',
    title: "when('click').map().filter() → navigate",
    description:
      "Was A6. The browser's own Observable, no Angular event binding: one delegated host.when('click').map(…).filter(…) subscription reads the clicked button's page. navigate() runs in the subscriber, synchronously inside the click's dispatch. The control for every other NO scenario.",
    links: [
      { label: "WICG explainer: when('click').filter() over a container (example 3)", url: 'https://github.com/WICG/observable#example-3' },
      WHEN,
      WHEN_SPEC,
      mdn('map()', 'map'),
      mdn('filter()', 'filter'),
      CHROME_STATUS,
      { label: 'Chrome 135 release notes: Observable API', url: 'https://developer.chrome.com/release-notes/135' },
    ],
  },
  {
    id: 'NO2',
    library: LIBRARY,
    path: 'native-switch-map',
    title: "when('click').switchMap(fetch) → navigate",
    description:
      'Was A7. As NO1, with .switchMap() to a fetch() of /api/slow (300 ms) before navigating. The mapper returns a Promise, which switchMap converts with Observable.from(). navigate() runs in the reaction to the fetch() the click started.',
    links: [mdn('switchMap()', 'switchMap'), spec('switchMap()'), CHROME_STATUS],
  },
  {
    id: 'NO3',
    library: LIBRARY,
    path: 'native-flat-map',
    title: "when('click').flatMap(fetch) → navigate",
    description:
      "Each click saves through fetch() (/api/slow, 300 ms) before navigating. The native flatMap() doesn't merge like RxJS mergeMap: it subscribes to one inner Observable at a time and queues the rest, like concatMap, so saves run in click order. navigate() runs in the reaction to the fetch() the click started (or, if clicks queue, the one the previous save's completion started).",
    links: [mdn('flatMap()', 'flatMap'), spec('flatMap()')],
  },
  {
    id: 'NO4',
    library: LIBRARY,
    path: 'native-take-until-catch',
    title: 'takeUntil(teardown) + inspect() + catch() + finally()',
    description:
      "One realistic chain: when('click').takeUntil(destroySignal.when('abort')) instead of a subscribe() signal; .inspect() logs each click and marks its button aria-busy; .switchMap() to a request with AbortSignal.timeout(250) on a 2 s endpoint, which fails; .catch() recovers with a fallback request (/api/slow, 100 ms); .finally() clears aria-busy. navigate() runs in the reaction to the fallback fetch(), which the timeout's task started, which the click started.",
    links: [
      mdn('takeUntil()', 'takeUntil'),
      spec('takeUntil()'),
      mdn('inspect()', 'inspect'),
      spec('inspect()'),
      mdn('catch()', 'catch'),
      spec('catch()'),
      mdn('finally()', 'finally'),
      spec('finally()'),
      { label: "WICG explainer: takeUntil(element.when('mouseup')) (example 2)", url: 'https://github.com/WICG/observable#example-2' },
      { label: 'MDN: AbortSignal.timeout()', url: `${MDN}/AbortSignal/timeout_static` },
    ],
  },
  {
    id: 'NO5',
    library: LIBRARY,
    path: 'native-drop-take',
    title: 'Click twice to confirm: take(1) arms, drop(1).take(1) navigates',
    description:
      "Per button, button.when('click').take(1) relabels it “Click again”, and button.when('click').drop(1).take(1) navigates on the second click, then everything re-arms. The first click of each pair is a control (no URL change); navigate() runs synchronously in the second click's dispatch.",
    instructions: 'Click a button twice: the first click arms it, the second opens the page.',
    links: [mdn('take()', 'take'), spec('take()'), mdn('drop()', 'drop'), spec('drop()')],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { click: 'nav-b', expect: [], label: 'click b (arm)' },
        { click: 'nav-b', expect: ['/b'], label: 'click b (confirm)' },
        { click: 'nav-c', expect: [], label: 'click c (arm)' },
        { click: 'nav-c', expect: ['/c'], label: 'click c (confirm)' },
      ],
    },
  },
  {
    id: 'NO6',
    library: LIBRARY,
    path: 'native-first-loop',
    title: "Async loop: for (;;) await host.when('click').first() → navigate",
    description:
      "An async loop instead of a subscription: each iteration subscribes with first(), awaits the next click, then navigates. first() resolves its Promise inside the click's dispatch, but navigate() runs in the await's continuation: a microtask whose reaction was registered at the previous iteration, before the click happened. Chrome carries the context from where the await was registered, which traces back to the loop's start at init, not to the click (the same happens with a plain `await new Promise(r => el.addEventListener('click', r, { once: true }))` loop).",
    links: [
      mdn('first()', 'first'),
      spec('first()'),
      { label: "WICG explainer: element.when('click').first().then(…) (Concerns)", url: 'https://github.com/WICG/observable#concerns' },
    ],
  },
  {
    id: 'NO7',
    library: LIBRARY,
    path: 'native-find-loop',
    title: "Async loop: for (;;) await host.when('click').find(isNavButton) → navigate",
    description:
      'As NO6 with find(): each iteration awaits the first click that lands on a page button and ignores the rest. find() resolves inside that click\'s dispatch; navigate() runs in the await\'s continuation, registered before the click.',
    links: [mdn('find()', 'find'), spec('find()')],
  },
  {
    id: 'NO8',
    library: LIBRARY,
    path: 'native-for-each',
    title: "await clicks.forEach(navigate, { signal })",
    description:
      "forEach() as the subscription: await pageClicks.forEach(navigate, { signal }) inside an async function. The callback runs synchronously in each click's dispatch, so navigate() does too; the Promise only settles when the stream ends (here, it rejects when the scenario is destroyed).",
    links: [mdn('forEach()', 'forEach'), spec('forEach()')],
  },
  {
    id: 'NO9',
    library: LIBRARY,
    path: 'native-debounce',
    title: 'Search debounced with new Observable(), synced to the URL',
    description:
      "input.when('input').switchMap(() => new Observable(subscriber => { setTimeout(next + complete, 300); subscriber.addTeardown(clearTimeout) })) → router.navigate([], { queryParams: { q } }). Each keystroke subscribes a fresh inner Observable whose setTimeout starts in that keystroke's task; switchMap aborts the previous one and its teardown clears the previous timer. navigate() runs in the last keystroke's timer (compare 6a, where RxJS debounceTime reuses the first keystroke's setInterval).",
    instructions: 'Type a few letters quickly. A soft navigation should follow when you stop typing.',
    links: [CONSTRUCTOR, SUBSCRIBER, { label: 'MDN: Subscriber.addTeardown()', url: `${MDN}/Subscriber/addTeardown` }, WHEN, NAVIGATE_QUERY_PARAMS],
    test: { kind: 'search', perKey: false },
  },
  {
    id: 'NO10',
    library: LIBRARY,
    path: 'native-polling-click',
    title: 'Polling started by the click: switchMap(every(500) → status → take(1))',
    description:
      "The native form of 5a. The click switchMaps to an interval Observable built with the constructor (setInterval in the subscribe callback, cleared by addTeardown), which switchMaps each tick to GET /api/status (a constructor Observable whose fetch() uses subscriber.signal), then filter(done).take(1). The job takes 1.5 s. navigate() runs in the reaction to the status fetch() of a later tick of the interval the click created.",
    links: [CONSTRUCTOR, SUBSCRIBER, { label: 'MDN: Subscriber.signal', url: `${MDN}/Subscriber/signal` }, mdn('take()', 'take')],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: 'NO11',
    library: LIBRARY,
    path: 'native-polling-background',
    title: 'Polling that predates the click: every(1000) subscribed at init',
    description:
      "The native form of the polling bug (5b). An interval Observable is subscribed when the scenario starts; the click's when('click') subscriber only records the page it waits for. A later tick maps to the pending job, switchMaps to GET /api/status, and navigate() runs in that fetch()'s reaction, which descends from the init, not from the click.",
    links: [CONSTRUCTOR, mdn('switchMap()', 'switchMap')],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: 'NO12',
    library: LIBRARY,
    path: 'native-from-promise',
    title: 'Observable.from(a Promise made at init) → navigate',
    description:
      "The pages the user may open come from /api/native/pages, fetched once when the scenario starts. Each click switchMaps to Observable.from(thatPromise).map(…). The Promise settled long before the click, but Observable.from() subscribes to it (calls then()) from the click, so navigate() runs in a microtask the click registered.",
    links: [mdn('from()', 'from_static'), spec('from()')],
  },
  {
    id: 'NO13',
    library: LIBRARY,
    path: 'native-from-stream',
    title: 'Observable.from(response.body): read a stream to the end → navigate',
    description:
      "The click fetches /api/native/stream, which streams four NDJSON lines over ~300 ms. Observable.from(response.body.pipeThrough(new TextDecoderStream())) reads the ReadableStream as an async iterable and reduce() joins the chunks; the last line names the page. navigate() runs once the last chunk has been read, in the stream's read() reactions that descend from the click's fetch().",
    links: [
      mdn('from()', 'from_static'),
      spec('from()'),
      mdn('reduce()', 'reduce'),
      { label: 'MDN: ReadableStream async iteration', url: `${MDN}/ReadableStream#async_iteration` },
    ],
  },
  {
    id: 'NO14',
    library: LIBRARY,
    path: 'native-from-iterable',
    title: "form.when('submit') → Observable.from(FormData) → navigate",
    description:
      "Observable.from() of a sync iterable: a small filter form whose submit buttons pick the page. form.when('submit').inspect(e => e.preventDefault()), then Observable.from(new FormData(form, submitter)).reduce() folds the entries into route params (page, sort). The click dispatches the submit event in its own task; navigate() runs in the microtask after it, from reduce()'s Promise.",
    links: [
      mdn('from()', 'from_static'),
      spec('from()'),
      mdn('reduce()', 'reduce'),
      { label: 'MDN: FormData() constructor with a submitter', url: `${MDN}/FormData/FormData` },
    ],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { click: 'nav-b', expect: ['/b?sort=newest'] },
        { click: 'nav-c', expect: ['/c?sort=newest'] },
        { click: 'nav-a', expect: ['/a?sort=newest'] },
        { click: 'nav-b', expect: ['/b?sort=newest'] },
      ],
    },
  },
  {
    id: 'NO15',
    library: LIBRARY,
    path: 'native-document-when',
    title: "document.when('click'), delegated at document level → navigate",
    description:
      "As NO1, but the delegate listens on document, the way click tracking and link interception are often written, filtered to this scenario's buttons. navigate() runs synchronously in the click's dispatch, at the document stage of bubbling.",
    links: [WHEN, WHEN_SPEC],
  },
  {
    id: 'NO16',
    library: LIBRARY,
    path: 'native-keydown-enter',
    title: "input.when('keydown').filter(Enter) → ?q=",
    description:
      "A search box that only searches on Enter: input.when('keydown').filter(e => e.key === 'Enter' && !e.isComposing).map(() => input.value) → router.navigate([], { queryParams: { q } }). Typing is a control; navigate() runs synchronously in the Enter keydown's dispatch.",
    instructions: 'Type a query and press Enter.',
    links: [WHEN, mdn('filter()', 'filter'), NAVIGATE_QUERY_PARAMS],
    test: {
      kind: 'steps',
      ready: 'search',
      steps: [
        { type: 'swi', into: 'search', expect: [] },
        { press: 'Enter', into: 'search', expect: ['?q=swi'] },
        { type: 'tch', into: 'search', expect: [] },
        { press: 'Enter', into: 'search', expect: ['?q=switch'] },
      ],
    },
  },
  {
    id: 'NO17',
    library: LIBRARY,
    path: 'native-capture',
    title: "when('click', { capture: true }) past stopPropagation() → navigate",
    description:
      "The buttons call event.stopPropagation() in their own (click) handler, as some component libraries' buttons do, so a bubbling delegate never sees the click. host.when('click', { capture: true }) runs on the way down instead. navigate() runs synchronously in the capture listener. ({ passive: true } isn't tested: it only stops preventDefault(), which a click navigation doesn't use.)",
    links: [WHEN, { label: 'WICG Observable spec: ObservableEventListenerOptions', url: `${SPEC}#dictdef-observableeventlisteneroptions` }],
  },
  {
    id: 'NO18',
    library: LIBRARY,
    path: 'native-rxjs-interop',
    title: "Native when('click') bridged into RxJS → switchMap(HttpClient) → navigate",
    description:
      "The migration path: new rxjs.Observable(sub => nativeClicks.subscribe({ next, error, complete }, { signal })) wraps the native stream (RxJS can't take it with from(): it has no Symbol.observable), then RxJS switchMap to HttpClient (/api/slow, 300 ms). navigate() runs in the reaction to HttpClient's fetch(), started synchronously from the click.",
    links: [
      { label: 'WICG explainer: userland libraries', url: 'https://github.com/WICG/observable#userland-libraries' },
      { label: 'RxJS docs: new Observable(subscribe)', url: 'https://rxjs.dev/guide/observable' },
      mdn('subscribe()', 'subscribe'),
    ],
  },
  {
    id: 'NO19',
    library: LIBRARY,
    path: 'native-navigation-api',
    title: "Experimental: navigation.when('navigate') + intercept(), no router push",
    description:
      "Plain <a href> links, no routerLink. navigation.when('navigate') filters for interceptable navigations inside this scenario and calls event.intercept({ handler }); the browser commits the URL synchronously in the click's dispatch, and the handler sets a signal the page renders from. The Angular route has componentless :page children so the router still matches these URLs on reload and back/forward, and every other navigation stays the router's.",
    links: [
      { label: 'MDN: Navigation navigate event', url: `${MDN}/Navigation/navigate_event` },
      { label: 'MDN: NavigateEvent.intercept()', url: `${MDN}/NavigateEvent/intercept` },
      WHEN,
    ],
  },
];
