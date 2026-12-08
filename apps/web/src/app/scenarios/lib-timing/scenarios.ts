import type { Scenario } from '../scenario';

type Link = { label: string; url: string };

const mdn = (label: string, path: string): Link => ({
  label: `MDN: ${label}`,
  url: `https://developer.mozilla.org/en-US/docs/${path}`,
});
const html = (label: string, path: string): Link => ({
  label: `HTML spec: ${label}`,
  url: `https://html.spec.whatwg.org/multipage/${path}`,
});
const rxjs = (name: string, path: string): Link => ({
  label: `RxJS API: ${name}`,
  url: `https://rxjs.dev/api/${path}`,
});
const rxjsSource = (label: string, path: string): Link => ({
  label: `RxJS 7 source: ${label}`,
  url: `https://github.com/ReactiveX/rxjs/blob/7.x/src/internal/${path}`,
});

const CHROME_SOFT_NAV: Link = {
  label: 'Chrome: soft navigations experiment',
  url: 'https://developer.chrome.com/docs/web-platform/soft-navigations-experiment',
};
const WICG_EXPLAINER: Link = {
  label: 'WICG explainer: the interaction context propagates through async work (AsyncContext / Task Attribution)',
  url: 'https://github.com/WICG/soft-navigations',
};
const ASYNC_CONTEXT: Link = {
  label: 'TC39 AsyncContext: a promise reaction runs in the context of its registration, not its resolution',
  url: 'https://github.com/tc39/proposal-async-context',
};
const SCHEDULING_SPEC: Link = {
  label: 'WICG Prioritized Task Scheduling spec',
  url: 'https://wicg.github.io/scheduling-apis/',
};

/** Async primitives: the (click) handler takes one hop, then calls router.navigate(). */
const primitives: Omit<Scenario, 'library'>[] = [
  {
    id: 'P1',
    path: 'async-sync',
    title: 'Sync: navigate() in the click handler (control)',
    description:
      'No hop. The (click) handler calls router.navigate() itself, so the navigation starts in the click task. The control for every P and O scenario.',
    links: [CHROME_SOFT_NAV, WICG_EXPLAINER],
  },
  {
    id: 'P2',
    path: 'async-queue-microtask',
    title: 'queueMicrotask(navigate)',
    description:
      'The click queues a microtask that calls router.navigate(). It runs at the end of the click task, before the browser does anything else, so it is still part of the click task.',
    links: [
      mdn('queueMicrotask()', 'Web/API/Window/queueMicrotask'),
      mdn('Using microtasks', 'Web/API/HTML_DOM_API/Microtask_guide'),
      html('microtask queuing', 'timers-and-user-prompts.html#microtask-queuing'),
    ],
  },
  {
    id: 'P3',
    path: 'async-promise-then',
    title: 'Promise.resolve().then(navigate)',
    description:
      'The click registers a promise reaction on an already-resolved promise. The reaction job runs as a microtask at the end of the click task.',
    links: [
      mdn('Promise.prototype.then()', 'Web/JavaScript/Reference/Global_Objects/Promise/then'),
      ASYNC_CONTEXT,
    ],
  },
  {
    id: 'P4',
    path: 'async-await',
    title: 'await in an async click handler',
    description:
      'The click handler is an async function that awaits Promise.resolve(), then calls router.navigate(). The continuation is a promise reaction, a microtask at the end of the click task.',
    links: [mdn('await', 'Web/JavaScript/Reference/Operators/await'), ASYNC_CONTEXT],
  },
  {
    id: 'P5',
    path: 'async-mutation-observer',
    title: 'MutationObserver callback',
    description:
      'A MutationObserver created at init watches a detached node. The click changes an attribute on it, and the observer callback calls router.navigate(). Mutation callbacks run as a microtask at the end of the click task, but the observer was registered before the click. Added because older libraries (Vue 2 nextTick, promise polyfills) used it as a microtask scheduler.',
    links: [
      mdn('MutationObserver', 'Web/API/MutationObserver'),
      { label: 'DOM spec: mutation observers', url: 'https://dom.spec.whatwg.org/#mutation-observers' },
    ],
  },
  {
    id: 'P6',
    path: 'async-set-timeout-0',
    title: 'setTimeout(navigate, 0)',
    description:
      'The click schedules a 0 ms timer. router.navigate() runs in the timer task, a new task the click scheduled.',
    links: [
      mdn('setTimeout()', 'Web/API/Window/setTimeout'),
      html('timers', 'timers-and-user-prompts.html#dom-settimeout'),
      WICG_EXPLAINER,
    ],
  },
  {
    id: 'P7',
    path: 'async-set-timeout-300',
    title: 'setTimeout(navigate, 300)',
    description:
      'The click schedules a 300 ms timer. router.navigate() runs in the timer task, 300 ms after the click.',
    links: [mdn('setTimeout()', 'Web/API/Window/setTimeout'), html('timers', 'timers-and-user-prompts.html#dom-settimeout')],
  },
  {
    id: 'P8',
    path: 'async-set-interval',
    title: 'setInterval started by the click, first tick',
    description:
      'The click starts a 100 ms interval. Its first tick clears it and calls router.navigate(), so the navigation runs in the first interval task.',
    links: [mdn('setInterval()', 'Web/API/Window/setInterval'), html('timers', 'timers-and-user-prompts.html#dom-setinterval')],
  },
  {
    id: 'P9',
    path: 'async-raf',
    title: 'requestAnimationFrame(navigate)',
    description:
      "The click requests an animation frame. router.navigate() runs in the next frame's animation frame callbacks, in the rendering step, not in a task of its own.",
    links: [
      mdn('requestAnimationFrame()', 'Web/API/Window/requestAnimationFrame'),
      html('animation frames', 'imagebitmap-and-animations.html#animation-frames'),
    ],
  },
  {
    id: 'P10',
    path: 'async-double-raf',
    title: 'Double requestAnimationFrame',
    description:
      'The click requests a frame, which requests another: the "after the next paint" idiom. router.navigate() runs in the second frame\'s callbacks, after the click\'s frame has painted.',
    links: [
      mdn('requestAnimationFrame()', 'Web/API/Window/requestAnimationFrame'),
      html('animation frames', 'imagebitmap-and-animations.html#animation-frames'),
    ],
  },
  {
    id: 'P11',
    path: 'async-idle-callback',
    title: 'requestIdleCallback(navigate)',
    description:
      'The click requests an idle callback (no timeout). router.navigate() runs in an idle period task after the next frame.',
    links: [
      mdn('requestIdleCallback()', 'Web/API/Window/requestIdleCallback'),
      { label: 'W3C requestIdleCallback spec', url: 'https://w3c.github.io/requestidlecallback/' },
    ],
  },
  {
    id: 'P12',
    path: 'async-message-channel',
    title: 'MessageChannel postMessage',
    description:
      "One MessageChannel created at init, like React's scheduler. The click posts a message on port2; port1's onmessage, set at init, calls router.navigate() in the message event's task.",
    links: [
      mdn('MessageChannel', 'Web/API/MessageChannel'),
      html('channel messaging', 'web-messaging.html#channel-messaging'),
      {
        label: "React's scheduler: one MessageChannel, created at module init, in browsers",
        url: 'https://github.com/facebook/react/blob/main/packages/scheduler/src/forks/Scheduler.js',
      },
    ],
  },
  {
    id: 'P13',
    path: 'async-window-post-message',
    title: 'window.postMessage to itself',
    description:
      "A message listener added to window at init. The click posts a message to its own window, and the listener calls router.navigate() in the message event's task.",
    links: [
      mdn('Window.postMessage()', 'Web/API/Window/postMessage'),
      html('posting messages', 'web-messaging.html#posting-messages'),
    ],
  },
  {
    id: 'P13b',
    path: 'async-broadcast-channel',
    title: 'BroadcastChannel postMessage',
    description:
      "Two BroadcastChannels on one name, opened at init (in practice the receiver is often another tab's). The click posts on one; the other's onmessage, set at init, calls router.navigate() in the message event's task. Compare with P12 and P13.",
    links: [
      mdn('BroadcastChannel', 'Web/API/BroadcastChannel'),
      html('broadcasting to other browsing contexts', 'web-messaging.html#broadcasting-to-other-browsing-contexts'),
    ],
  },
  {
    id: 'P14',
    path: 'async-post-task-user-visible',
    title: "scheduler.postTask(navigate, { priority: 'user-visible' })",
    description:
      'The click posts a scheduler task at the default priority. router.navigate() runs in that task.',
    links: [mdn('Scheduler.postTask()', 'Web/API/Scheduler/postTask'), SCHEDULING_SPEC],
  },
  {
    id: 'P15',
    path: 'async-post-task-background',
    title: "scheduler.postTask(navigate, { priority: 'background' })",
    description:
      'As P14 at background priority, which runs after rendering and other work. router.navigate() runs in that low-priority task.',
    links: [
      mdn('Scheduler.postTask()', 'Web/API/Scheduler/postTask'),
      mdn('Prioritized Task Scheduling API', 'Web/API/Prioritized_Task_Scheduling_API'),
      SCHEDULING_SPEC,
    ],
  },
  {
    id: 'P16',
    path: 'async-scheduler-yield',
    title: 'await scheduler.yield()',
    description:
      'The async click handler yields to the main thread, then calls router.navigate(). The continuation runs in a new prioritized task the yield scheduled.',
    links: [
      mdn('Scheduler.yield()', 'Web/API/Scheduler/yield'),
      { label: 'Chrome: use scheduler.yield() to break up long tasks', url: 'https://developer.chrome.com/blog/use-scheduler-yield' },
      SCHEDULING_SPEC,
    ],
  },
  {
    id: 'P17',
    path: 'async-fetch',
    title: 'await fetch(/api/slow)',
    description:
      'The async click handler awaits fetch() of /api/slow (300 ms) and its JSON body, then calls router.navigate() in the promise reaction after the response arrives.',
    links: [mdn('fetch()', 'Web/API/Window/fetch'), WICG_EXPLAINER],
  },
  {
    id: 'P18',
    path: 'async-xhr',
    title: 'XMLHttpRequest load event',
    description:
      "The click sends a raw XMLHttpRequest to /api/slow (300 ms); the load listener calls router.navigate() in the networking task that fires load. The app's HttpClient uses withFetch(), so this is the only XHR coverage.",
    links: [mdn('XMLHttpRequest', 'Web/API/XMLHttpRequest'), { label: 'XHR spec', url: 'https://xhr.spec.whatwg.org/' }],
  },
  {
    id: 'P19',
    path: 'async-worker',
    title: 'Web Worker round trip',
    description:
      "A module worker from a Blob URL, started at init, echoes every message. The click posts it a message; the worker's reply arrives as a message event on the main thread, whose onmessage (set at init) calls router.navigate().",
    links: [
      mdn('Using Web Workers', 'Web/API/Web_Workers_API/Using_web_workers'),
      mdn('Worker() constructor, type: module', 'Web/API/Worker/Worker'),
    ],
  },
  {
    id: 'P19b',
    path: 'async-worker-promise',
    title: 'Web Worker round trip, awaited as a Promise (Comlink style)',
    description:
      "The same worker as P19, but the click creates a Promise, posts the message, and awaits it; the worker's reply resolves it from the main thread's message event. router.navigate() runs in the promise reaction, which the click registered. This is how Comlink wraps worker calls.",
    links: [
      { label: 'Comlink: worker calls return Promises', url: 'https://github.com/GoogleChromeLabs/comlink' },
      ASYNC_CONTEXT,
    ],
  },
  {
    id: 'P20',
    path: 'async-indexeddb',
    title: 'IndexedDB get request',
    description:
      'A database opened at init. The click reads one key; the request\'s success event calls router.navigate() in the IndexedDB task that fires it.',
    links: [
      mdn('IDBObjectStore.get()', 'Web/API/IDBObjectStore/get'),
      mdn('Using IndexedDB', 'Web/API/IndexedDB_API/Using_IndexedDB'),
    ],
  },
  {
    id: 'P20b',
    path: 'async-indexeddb-promise',
    title: 'IndexedDB get request, awaited as a Promise (idb style)',
    description:
      "As P20, but the click wraps the request in a Promise that its success event resolves, and awaits it, as the idb library does. router.navigate() runs in the promise reaction, which the click registered.",
    links: [
      { label: 'idb: IndexedDB with Promises (wraps each request in a Promise)', url: 'https://github.com/jakearchibald/idb' },
      ASYNC_CONTEXT,
    ],
  },
  {
    id: 'P21',
    path: 'async-digest',
    title: 'await crypto.subtle.digest()',
    description:
      'The async click handler awaits a SHA-256 digest, computed off the main thread, then calls router.navigate() in the promise reaction after the digest resolves.',
    links: [mdn('SubtleCrypto.digest()', 'Web/API/SubtleCrypto/digest')],
  },
  {
    id: 'P22',
    path: 'async-web-locks',
    title: 'navigator.locks.request(name, navigate)',
    description:
      'The click requests a Web Lock; the lock callback calls router.navigate() once the lock is granted, in a later task.',
    links: [mdn('LockManager.request()', 'Web/API/LockManager/request'), mdn('Web Locks API', 'Web/API/Web_Locks_API')],
  },
  {
    id: 'P22b',
    path: 'async-web-locks-promise',
    title: 'await navigator.locks.request(name, async () => {})',
    description:
      'As P22, but the click awaits the Promise request() returns, which resolves after the lock callback finishes, and then calls router.navigate() in that promise reaction.',
    links: [mdn('LockManager.request()', 'Web/API/LockManager/request')],
  },
  {
    id: 'P23',
    path: 'async-view-transition',
    title: 'document.startViewTransition(() => navigate())',
    description:
      "The click starts a view transition and calls router.navigate() inside the update callback, returning its promise. The browser calls the callback after it captures the old state, in the next rendering step. Angular's withViewTransitions() does the same from the router's side.",
    links: [
      mdn('Document.startViewTransition()', 'Web/API/Document/startViewTransition'),
      mdn('Using the View Transition API', 'Web/API/View_Transition_API/Using'),
      { label: 'CSS View Transitions spec', url: 'https://drafts.csswg.org/css-view-transitions-1/#dom-document-startviewtransition' },
    ],
  },
  {
    id: 'P24',
    path: 'async-interval-flag',
    title: 'Poll started at init: the click sets a flag',
    description:
      'A setInterval(500) started when the page renders. The click only stores what to do; the next tick of the existing interval calls router.navigate(), in a task the click did not schedule. The minimal native form of the polling bug (5b).',
    links: [mdn('setInterval()', 'Web/API/Window/setInterval'), WICG_EXPLAINER],
  },
  {
    id: 'P25',
    path: 'async-interval-promise',
    title: 'Poll started at init resolves a Promise the click awaits',
    description:
      'As P24, but the click creates a Promise, hands its resolve to the existing interval, and awaits it. The interval task resolves it; router.navigate() runs in the promise reaction, which the click registered. A reaction runs in the context it was registered in, not the one that resolved it, so this tests whether that holds for soft navigations.',
    links: [ASYNC_CONTEXT, mdn('await', 'Web/JavaScript/Reference/Operators/await'), WICG_EXPLAINER],
  },
  {
    id: 'P26',
    path: 'async-interval-callback',
    title: 'Poll started at init calls the callback the click registered',
    description:
      'As P24, EventEmitter style: the click pushes a callback onto a plain list, and the next tick of the existing interval calls it synchronously. Registering a function carries no context, so router.navigate() runs in the interval task, as in P24.',
    links: [mdn('setInterval()', 'Web/API/Window/setInterval'), WICG_EXPLAINER],
  },
];

/** RxJS operators: (click) → Subject.next() → operator → subscriber calls router.navigate(). */
const operators: Omit<Scenario, 'library'>[] = [
  {
    id: 'O1',
    path: 'rxjs-subject',
    title: 'Subject, no operator (control)',
    description:
      'The click calls next() on a Subject, and the subscriber calls router.navigate() synchronously, in the click task. The control for the O scenarios.',
    links: [rxjs('Subject', 'index/class/Subject'), CHROME_SOFT_NAV],
  },
  {
    id: 'O2',
    path: 'rxjs-delay',
    title: 'delay(300)',
    description:
      'delay(300) schedules each click on asyncScheduler, a setInterval the click starts; router.navigate() runs in that timer task 300 ms later.',
    links: [rxjs('delay', 'operators/delay'), rxjsSource('AsyncAction (asyncScheduler uses setInterval)', 'scheduler/AsyncAction.ts')],
  },
  {
    id: 'O3',
    path: 'rxjs-from-event',
    title: "fromEvent(host, 'click') → delay(300)",
    description:
      "As O2, but the source is fromEvent() on the scenario's host element, a native listener delegated to the buttons, instead of Angular's (click). router.navigate() runs in the delay's timer task.",
    links: [rxjs('fromEvent', 'index/function/fromEvent'), rxjs('delay', 'operators/delay')],
  },
  {
    id: 'O4',
    path: 'rxjs-debounce-time',
    title: 'debounceTime(300), one click per step',
    description:
      "debounceTime(300) starts an asyncScheduler timer on the click; router.navigate() runs in that timer task 300 ms later. One click per step, so the timer is never rescheduled by a later event (see 6a for bursts).",
    links: [rxjs('debounceTime', 'operators/debounceTime'), rxjsSource('AsyncAction', 'scheduler/AsyncAction.ts')],
  },
  {
    id: 'O5',
    path: 'rxjs-throttle-time',
    title: 'throttleTime(300), leading',
    description:
      'throttleTime(300) with its defaults emits the leading value at once, so router.navigate() runs synchronously in the click task; the 300 ms window only drops later clicks.',
    links: [rxjs('throttleTime', 'operators/throttleTime')],
  },
  {
    id: 'O6',
    path: 'rxjs-throttle-time-trailing',
    title: 'throttleTime(300, …, { leading: false, trailing: true })',
    description:
      "The click opens a 300 ms throttle window on asyncScheduler; the trailing value is emitted when it closes, so router.navigate() runs in the window's timer task.",
    links: [rxjs('throttleTime', 'operators/throttleTime')],
  },
  {
    id: 'O7',
    path: 'rxjs-audit-time',
    title: 'auditTime(300)',
    description:
      'The click starts a 300 ms audit timer on asyncScheduler; the latest value is emitted when it fires, so router.navigate() runs in that timer task.',
    links: [rxjs('auditTime', 'operators/auditTime')],
  },
  {
    id: 'O8',
    path: 'rxjs-sample-time',
    title: 'sampleTime(300)',
    description:
      'sampleTime(300) samples on an interval that starts when the pipeline is subscribed, at page init, so it predates the click. router.navigate() runs in the next tick of that existing interval.',
    links: [rxjs('sampleTime', 'operators/sampleTime'), rxjsSource('sampleTime (interval from subscription)', 'operators/sampleTime.ts')],
  },
  {
    id: 'O9',
    path: 'rxjs-buffer-time',
    title: 'bufferTime(300)',
    description:
      'bufferTime(300) closes a buffer every 300 ms from subscription, each timer started by the previous one, so the chain predates the click. The first non-empty buffer navigates to its last page, in the timer task that closed it.',
    links: [rxjs('bufferTime', 'operators/bufferTime'), rxjsSource('bufferTime', 'operators/bufferTime.ts')],
  },
  {
    id: 'O10',
    path: 'rxjs-observe-on-async',
    title: 'observeOn(asyncScheduler)',
    description:
      'Each click is re-emitted on asyncScheduler, a 0 ms setInterval the click starts. router.navigate() runs in that timer task.',
    links: [
      rxjs('observeOn', 'operators/observeOn'),
      rxjs('asyncScheduler', 'index/const/asyncScheduler'),
      rxjsSource('AsyncAction', 'scheduler/AsyncAction.ts'),
    ],
  },
  {
    id: 'O11',
    path: 'rxjs-observe-on-asap',
    title: 'observeOn(asapScheduler)',
    description:
      'Each click is re-emitted on asapScheduler, which RxJS 7 runs from Promise.resolve().then(), so router.navigate() runs in a microtask at the end of the click task.',
    links: [
      rxjs('asapScheduler', 'index/const/asapScheduler'),
      rxjsSource('Immediate (asapScheduler uses a resolved Promise)', 'util/Immediate.ts'),
    ],
  },
  {
    id: 'O12',
    path: 'rxjs-observe-on-animation-frame',
    title: 'observeOn(animationFrameScheduler)',
    description:
      "Each click is re-emitted on animationFrameScheduler, so router.navigate() runs in the next frame's requestAnimationFrame callback. Browser only.",
    links: [
      rxjs('animationFrameScheduler', 'index/const/animationFrameScheduler'),
      rxjsSource('AnimationFrameAction', 'scheduler/AnimationFrameAction.ts'),
    ],
  },
  {
    id: 'O13',
    path: 'rxjs-switch-map-http',
    title: 'switchMap → HttpClient /api/slow',
    description:
      'Each click switches to HttpClient.get(/api/slow, 300 ms) on the fetch backend; router.navigate() runs in the subscriber after the response arrives.',
    links: [rxjs('switchMap', 'operators/switchMap')],
  },
  {
    id: 'O14',
    path: 'rxjs-exhaust-map-http',
    title: 'exhaustMap → HttpClient /api/slow',
    description:
      'As O13 with exhaustMap, which ignores clicks while a request is in flight. router.navigate() runs after the response.',
    links: [rxjs('exhaustMap', 'operators/exhaustMap')],
  },
  {
    id: 'O15',
    path: 'rxjs-concat-map-http',
    title: 'concatMap → HttpClient /api/slow',
    description:
      'As O13 with concatMap, which queues clicks behind the request in flight. One click per step, so each request starts from its click. router.navigate() runs after the response.',
    links: [rxjs('concatMap', 'operators/concatMap')],
  },
  {
    id: 'O16',
    path: 'rxjs-merge-map-http',
    title: 'mergeMap → HttpClient /api/slow',
    description:
      'As O13 with mergeMap, which runs requests in parallel. router.navigate() runs after the response.',
    links: [rxjs('mergeMap', 'operators/mergeMap')],
  },
  {
    id: 'O17',
    path: 'rxjs-with-latest-from',
    title: 'withLatestFrom(a timer already running)',
    description:
      'withLatestFrom(timer(0, 1000)), the timer subscribed at page init. The click emits at once with the timer\'s latest value, so router.navigate() runs synchronously in the click task; the timer is only read.',
    links: [rxjs('withLatestFrom', 'operators/withLatestFrom')],
  },
  {
    id: 'O18',
    path: 'rxjs-zip',
    title: 'zip(clicks, an interval already running)',
    description:
      'zip(clicks, interval(1500)), the interval subscribed at page init. Each click waits for the next tick, so router.navigate() runs in the interval task, which predates the click. The interval is slower than the clicks, so no tick is buffered; with a buffered tick zip would emit in the click task.',
    links: [rxjs('zip', 'index/function/zip'), rxjs('interval', 'index/function/interval')],
    test: { kind: 'pages', timeoutMs: 4000 },
  },
  {
    id: 'O19',
    path: 'rxjs-combine-latest',
    title: 'combineLatest with a BehaviorSubject',
    description:
      'combineLatest([clicks, filters$]), filters$ a BehaviorSubject with a value since init. The click emits at once, so router.navigate() runs synchronously in the click task.',
    links: [rxjs('combineLatest', 'index/function/combineLatest'), rxjs('BehaviorSubject', 'index/class/BehaviorSubject')],
  },
  {
    id: 'O20',
    path: 'rxjs-to-observable',
    title: 'toObservable(signal), the click sets the signal',
    description:
      "The click sets a signal; toObservable() emits it from an effect, which Angular runs during the change detection the signal write scheduled. router.navigate() runs in that later task, as in A1.",
    links: [
      { label: 'Angular API: toObservable', url: 'https://angular.dev/api/core/rxjs-interop/toObservable' },
      { label: 'Angular docs: RxJS interop', url: 'https://angular.dev/ecosystem/rxjs-interop' },
    ],
  },
  {
    id: 'O21',
    path: 'rxjs-first-value-from',
    title: 'await firstValueFrom(ticks$), ticks$ fed by an existing interval',
    description:
      "An interval(500), subscribed at init, feeds a Subject. The click handler awaits firstValueFrom() of that Subject: the Promise is created and awaited in the click task, and resolved from the interval's task. router.navigate() runs in the promise reaction. Compare with O22, the same Subject subscribed directly. If this one is reported, awaiting a Promise is a mitigation for the polling bug.",
    links: [rxjs('firstValueFrom', 'index/function/firstValueFrom'), ASYNC_CONTEXT],
  },
  {
    id: 'O22',
    path: 'rxjs-subject-take-1',
    title: 'ticks$.pipe(take(1)), ticks$ fed by an existing interval',
    description:
      "As O21, but the click subscribes to the same Subject directly with take(1). The Subject emits synchronously in the interval's task, so router.navigate() runs there.",
    links: [rxjs('take', 'operators/take'), rxjs('Subject', 'index/class/Subject')],
  },
  {
    id: 'O23',
    path: 'rxjs-retry',
    title: 'HTTP fails once, retry({ count: 1, delay: 300 })',
    description:
      'The click requests /api/timing/flaky, which answers 503 the first time per id; retry() waits 300 ms on a timer started from the error, requests again, and router.navigate() runs after the second response. The 503 shows in the console as a failed request, as expected.',
    links: [rxjs('retry', 'operators/retry')],
  },
  {
    id: 'O24',
    path: 'rxjs-share',
    title: 'share() over an existing interval, the click takes 1',
    description:
      "interval(500).pipe(share()), kept running since init by another subscriber, like a live ticker. The click subscribes with take(1), joining the shared subscription, so router.navigate() runs in the existing interval's task.",
    links: [rxjs('share', 'operators/share'), rxjs('take', 'operators/take')],
  },
];

export const scenarios: Scenario[] = [
  ...primitives.map((s) => ({ ...s, library: 'Async primitives' })),
  ...operators.map((s) => ({ ...s, library: 'RxJS operators' })),
];
