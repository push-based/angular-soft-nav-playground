import type { Scenario } from '../scenario';

const NAVIGATE_QUERY_PARAMS = {
  label: 'Angular docs: router.navigate([], { queryParams })',
  url: 'https://angular.dev/guide/routing/read-route-state',
};

export const scenarios: Scenario[] = [
  {
    id: 'A1',
    library: 'Angular signals',
    path: 'angular-effect-navigate',
    title: 'Click sets a signal, an effect() navigates',
    description:
      'The click handler only writes a signal. An effect() reads it and calls router.navigate(). Angular runs effects during the change detection the signal write scheduled, so the navigation runs in a later task than the click.',
    links: [
      { label: 'Angular docs: effects, syncing signal state to imperative APIs', url: 'https://angular.dev/guide/signals/effect' },
    ],
  },
  {
    id: 'A2',
    library: 'Angular signals',
    path: 'angular-http-resource',
    title: 'Click → httpResource loads → effect() navigates',
    description:
      'The click sets the id an httpResource() is keyed by (clicking the loaded one calls reload()). The resource requests /api/slow (300 ms) from its own effect, and when value() changes an effect() calls router.navigate().',
    links: [
      { label: 'Angular docs: httpResource, reactive request, signals usable in effect', url: 'https://angular.dev/guide/http/http-resource' },
      { label: 'Angular docs: resource params, status and reload()', url: 'https://angular.dev/guide/signals/resource' },
    ],
  },
  {
    id: 'A3',
    library: 'Angular signals',
    path: 'angular-debounced-search',
    title: 'Search with debounced(), synced to the URL',
    description:
      "The debounced() guide's search box: (input) sets a signal, debounced(query, 300) settles it, and an effect() syncs the settled value to ?q=. Unlike 6a's debounceTime, debounced() starts a fresh setTimeout from its effect after every keystroke.",
    instructions: 'Type a few letters quickly. A soft navigation should follow when you stop typing.',
    links: [
      { label: 'Angular docs: debounced() (experimental)', url: 'https://angular.dev/guide/signals/debounced' },
      NAVIGATE_QUERY_PARAMS,
    ],
    test: { kind: 'search', perKey: false },
  },
  {
    id: 'A4',
    library: 'Angular forms',
    path: 'angular-signal-forms-search',
    title: 'Signal Forms: debounced search field, synced to the URL',
    description:
      'A Signal Forms field with debounce(query, 300) in its schema, so the model changes only once typing pauses; an effect() syncs the model to ?q=. The debounce is a setTimeout started from each input event.',
    instructions: 'Type a few letters quickly. A soft navigation should follow when you stop typing.',
    links: [
      { label: 'Angular docs: Signal Forms debounce() for a search field', url: 'https://angular.dev/guide/forms/signals/form-logic' },
      { label: 'Angular docs: Signal Forms debouncing (async operations)', url: 'https://angular.dev/guide/forms/signals/async-operations' },
      NAVIGATE_QUERY_PARAMS,
    ],
    test: { kind: 'search', perKey: false },
  },
  {
    id: 'A5',
    library: 'Angular forms',
    path: 'angular-signal-forms-submit',
    title: 'Signal Forms: submit() → HTTP → navigate',
    description:
      "The submission guide's side-effect flow: the click awaits submit(form, action), the action saves through HttpClient (/api/slow, 300 ms), and on success the handler calls router.navigate().",
    links: [
      { label: 'Angular docs: Signal Forms submission, handling side effects', url: 'https://angular.dev/guide/forms/signals/form-submission' },
    ],
  },
  {
    id: 'A6',
    library: 'Native Observable',
    path: 'angular-native-observable',
    title: "Native Observable: when('click') → navigate",
    description:
      "The browser's own Observable, no Angular event binding: one delegated host.when('click').map(…).filter(…) subscription reads the clicked button's page and calls router.navigate() in the subscriber. The control for A7.",
    links: [
      { label: 'WICG explainer: when(\'click\').filter() over a container', url: 'https://github.com/WICG/observable' },
      { label: 'WICG Observable spec', url: 'https://wicg.github.io/observable/' },
      { label: 'MDN: EventTarget.when()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/when' },
      { label: 'Chrome Platform Status: Observable API, shipped in 135', url: 'https://chromestatus.com/feature/5154593776599040' },
      { label: 'Chrome 135 release notes: Observable API', url: 'https://developer.chrome.com/release-notes/135' },
    ],
  },
  {
    id: 'A7',
    library: 'Native Observable',
    path: 'angular-native-observable-fetch',
    title: "Native Observable: when('click').switchMap(fetch) → navigate",
    description:
      "As A6, with .switchMap() to a fetch() of /api/slow (300 ms) before navigating. The mapper returns a Promise, which the native switchMap converts with Observable.from().",
    links: [
      { label: 'MDN: Observable.switchMap() with fetch()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Observable/switchMap' },
      { label: 'WICG Observable spec: switchMap()', url: 'https://wicg.github.io/observable/#dom-observable-switchmap' },
      { label: 'Chrome Platform Status: Observable API, shipped in 135', url: 'https://chromestatus.com/feature/5154593776599040' },
    ],
  },
];
