import type { Scenario } from '../scenario';

type Link = NonNullable<Scenario['links']>[number];

const ROUTER_LINK_QUERY: Link = {
  label: 'Angular API: RouterLink, query params and fragments',
  url: 'https://angular.dev/api/router/RouterLink#setting-and-handling-query-params-and-fragments',
};
const PARAM_REUSE: Link[] = [
  { label: 'Angular docs (v17, archived): observable paramMap and component reuse', url: 'https://v17.angular.io/guide/router-tutorial-toh#observable-parammap-and-component-reuse' },
  { label: 'Angular docs: route parameters', url: 'https://angular.dev/guide/routing/read-route-state#route-parameters' },
  { label: 'Angular docs: the router reuses the component between /user/1 and /user/2', url: 'https://angular.dev/guide/routing/data-fetching-with-resources#transitional-states-during-pending-navigations' },
  { label: 'Angular API: ActivatedRoute.paramMap', url: 'https://angular.dev/api/router/ActivatedRoute#paramMap' },
];
const LOADING: Link[] = [
  { label: 'Angular docs: httpResource, @if (hasValue()) … @else if (isLoading())', url: 'https://angular.dev/guide/http/http-resource#using-httpresource' },
  { label: 'Angular docs: resource status', url: 'https://angular.dev/guide/signals/resource#resource-status' },
];
const REDIRECTS: Link = {
  label: 'Angular docs: redirecting routes',
  url: 'https://angular.dev/guide/routing/redirecting-routes#how-to-configure-redirects',
};
const DEFER: Link = {
  label: 'Angular docs: @defer with @placeholder',
  url: 'https://angular.dev/guide/templates/defer#show-placeholder-content-with-placeholder',
};
const SEARCH_RESULTS =
  'Type a few letters. The results list renders from ?q= once the router has navigated.';

/**
 * The Angular Router's other ways to navigate or change the URL, and the forms patterns that
 * navigate (Reactive Forms, template-driven). Scenarios 0–4b and 6a/6b cover the basics.
 */
export const scenarios: Scenario[] = [
  {
    id: 'RT1',
    library: 'Angular Router',
    path: 'router-navigate-by-url',
    title: 'router.navigateByUrl() in a (click) handler',
    description:
      'Like scenario 2, but the handler calls router.navigateByUrl() with an absolute URL string instead of navigate() with commands. The call runs synchronously in the click task.',
    links: [
      { label: 'Angular docs: router.navigateByUrl()', url: 'https://angular.dev/guide/routing/navigate-to-routes#routernavigatebyurl' },
      { label: 'Angular API: Router.navigateByUrl', url: 'https://angular.dev/api/router/Router#navigateByUrl' },
    ],
  },
  {
    id: 'RT2',
    library: 'Angular Router',
    path: 'router-link-button',
    title: 'routerLink on a <button>',
    description:
      "routerLink on a <button> rather than an <a>: no href, so the browser has no link to follow, and RouterLink's own click listener calls navigateByUrl() synchronously in the click task.",
    links: [{ label: 'Angular API: RouterLink, applied to any element', url: 'https://angular.dev/api/router/RouterLink#description' }],
  },
  {
    id: 'RT3',
    library: 'Angular Router',
    path: 'router-link-keyboard',
    title: 'Keyboard: focus a routerLink and press Enter',
    description:
      "Plain routerLink anchors, activated from the keyboard. Enter on a focused <a href> makes the browser fire a click on it in the keydown's task, and RouterLink navigates from that click. The trusted interaction is the keydown.",
    instructions: 'Tab to a page link and press Enter. Each Enter should add one entry.',
    links: [
      { label: 'Angular docs: how to use RouterLink', url: 'https://angular.dev/guide/routing/navigate-to-routes#how-to-use-routerlink' },
    ],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { press: 'Enter', into: 'nav-b', expect: ['/b'] },
        { press: 'Enter', into: 'nav-c', expect: ['/c'] },
        { press: 'Enter', into: 'nav-a', expect: ['/a'] },
        { press: 'Enter', into: 'nav-b', expect: ['/b'] },
      ],
    },
  },
  {
    id: 'RT4a',
    library: 'Angular Router',
    path: 'router-query-tabs',
    title: 'Tabs synced to ?tab= with routerLink [queryParams]',
    description:
      'Each tab is a routerLink to the current route with [queryParams]="{ tab }". The router navigates from the click; only the query changes, so no component is created: the content re-renders from queryParamMap.',
    links: [
      ROUTER_LINK_QUERY,
      { label: 'Angular API: ActivatedRoute.queryParamMap', url: 'https://angular.dev/api/router/ActivatedRoute#queryParamMap' },
    ],
    test: { kind: 'pages', url: '?tab={page}' },
  },
  {
    id: 'RT4b',
    library: 'Angular Router',
    path: 'router-query-tabs-merge',
    title: "Tabs with queryParamsHandling: 'merge'",
    description:
      'As RT4a, with queryParamsHandling="merge", so another query param (?view=list) survives the tab change. The router navigates from the click.',
    links: [
      ROUTER_LINK_QUERY,
      { label: "Angular docs: queryParamsHandling: 'merge'", url: 'https://angular.dev/guide/routing/read-route-state#query-parameters' },
      { label: 'Angular API: QueryParamsHandling', url: 'https://angular.dev/api/router/QueryParamsHandling' },
    ],
    test: { kind: 'pages', url: '?tab={page}&view=list' },
  },
  {
    id: 'RT5',
    library: 'Angular Router',
    path: 'router-fragment',
    title: 'routerLink with a fragment (hash-only URL change)',
    description:
      "Each link is a routerLink to the current route with fragment=\"<page>\". The router navigates from the click and pushes a URL that differs only in its hash; the content re-renders from ActivatedRoute.fragment. Anchor scrolling is off (the router's default).",
    links: [
      ROUTER_LINK_QUERY,
      { label: 'Angular API: ActivatedRoute.fragment', url: 'https://angular.dev/api/router/ActivatedRoute#fragment' },
      { label: 'Angular docs: toSignal(route.fragment)', url: 'https://angular.dev/guide/routing/testing#query-parameters-and-fragments' },
    ],
    test: { kind: 'pages', url: '#{page}' },
  },
  {
    id: 'RT6a',
    library: 'Angular Router',
    path: 'router-param-reuse',
    title: 'Param route (:id): component reused, renders from paramMap',
    description:
      'routerLinks between /a, /b and /c of one `:id` route. Only the param changes, so the router keeps the component instance (the page shows its instance number) and paramMap emits the new id during the navigation, which runs from the click.',
    links: PARAM_REUSE,
  },
  {
    id: 'RT6b',
    library: 'Angular Router',
    path: 'router-param-reuse-http',
    title: 'Param route (:id): paramMap.pipe(switchMap(http))',
    description:
      'As RT6a, but the reused component loads each id with paramMap.pipe(switchMap(id => http.get(/api/slow, 300 ms))). The URL changes in the click\'s navigation; the new content renders 300 ms later from the fetch the navigation started. The previous page stays on screen meanwhile.',
    links: PARAM_REUSE,
  },
  {
    id: 'RT7a',
    library: 'Angular Router',
    path: 'router-loading-text',
    title: 'Page loads its data: "Loading…" text, then content',
    description:
      'routerLinks to pages that each load their data with httpResource (/api/slow, 500 ms). The router renders the new page straight away with "Loading page B…" text, then the data replaces it. Two contentful paints follow the URL change: which one does Chrome report?',
    links: LOADING,
  },
  {
    id: 'RT7b',
    library: 'Angular Router',
    path: 'router-loading-skeleton',
    title: 'Page loads its data: text-free skeleton, then content',
    description:
      'As RT7a, but the placeholder is a skeleton of grey bars with no text, which is not a contentful paint. The only contentful paint is the data, 500 ms after the URL change, from the fetch the navigation started.',
    links: [...LOADING, DEFER],
  },
  {
    id: 'RT7c',
    library: 'Angular Router',
    path: 'router-loading-skeleton-active',
    title: 'Skeleton, then content, with routerLinkActive on the links',
    description:
      "As RT7b, but the links highlight the current page with routerLinkActive, as most navs do. The router toggles the class on the links when it activates the new route, right after the URL change, and repainting the link's text is a contentful paint: it comes before the data.",
    links: [
      ...LOADING,
      { label: 'Angular API: RouterLinkActive', url: 'https://angular.dev/api/router/RouterLinkActive' },
    ],
  },
  {
    id: 'RT8',
    library: 'Angular Router',
    path: 'router-named-outlet',
    title: 'Named outlet opened by a link: /(panel:b)',
    description:
      'routerLinks with [{ outlets: { panel: [page] } }] open a page in <router-outlet name="panel">, leaving the primary outlet alone. The URL becomes /scenarios/router-named-outlet/(panel:b). The router navigates from the click.',
    instructions: 'Open the panels in turn. Each click should add one entry ending in (panel:…).',
    links: [
      { label: 'Angular docs: secondary routes with named outlets', url: 'https://angular.dev/guide/routing/show-routes-with-outlets#secondary-routes-with-named-outlets' },
      { label: 'Angular API: RouterOutlet, named outlets and (outlet:path) URLs', url: 'https://angular.dev/api/router/RouterOutlet#description' },
      { label: "Angular docs (v17, archived): [routerLink]=\"[{ outlets: { popup: ['compose'] } }]\"", url: 'https://v17.angular.io/guide/router-tutorial-toh#secondary-route-navigation-merging-routes-during-navigation' },
    ],
    test: {
      kind: 'steps',
      ready: 'panel-b',
      steps: [
        { click: 'panel-b', expect: ['/(panel:b)'] },
        { click: 'panel-c', expect: ['/(panel:c)'] },
        { click: 'panel-a', expect: ['/(panel:a)'] },
        { click: 'panel-b', expect: ['/(panel:b)'] },
      ],
    },
  },
  {
    id: 'RT9a',
    library: 'Angular Router',
    path: 'router-redirect',
    title: "Link to an old path, redirectTo: ':page'",
    description:
      "The links point at old/<page>, a route with redirectTo: ':page'. The router applies the redirect while matching, so the URL goes straight to /<page> in the navigation the click started; /old/… is never pushed.",
    links: [REDIRECTS, { label: 'Angular API: Route.redirectTo', url: 'https://angular.dev/api/router/Route#redirectTo' }],
  },
  {
    id: 'RT9b',
    library: 'Angular Router',
    path: 'router-redirect-fn',
    title: 'Link to an old path, redirectTo as a function',
    description:
      'As RT9a, but redirectTo is a function (Angular 18+) that builds the new URL from the route params. It runs synchronously while the router matches routes, in the navigation the click started.',
    links: [
      { label: 'Angular docs: conditional redirects (redirectTo function)', url: 'https://angular.dev/guide/routing/redirecting-routes#conditional-redirects' },
      { label: 'Angular API: Route.redirectTo', url: 'https://angular.dev/api/router/Route#redirectTo' },
    ],
  },
  {
    id: 'RT10',
    library: 'Angular Router',
    path: 'router-load-children-can-match',
    title: 'loadChildren behind an async canMatch',
    description:
      'The pages are child routes loaded with loadChildren, behind a canMatch guard that waits for /api/slow (300 ms), like a feature-flag check. canMatch runs on every navigation, so each click waits for the request before the router matches, updates the URL and renders. The chunk itself loads with the first page.',
    links: [
      { label: 'Angular docs: lazily loaded routes (loadChildren)', url: 'https://angular.dev/guide/routing/loading-strategies#lazily-loaded-components-and-routes' },
      { label: 'Angular docs: CanMatch guards', url: 'https://angular.dev/guide/routing/route-guards#canmatch' },
    ],
  },
  {
    id: 'RT11a',
    library: 'Angular Router',
    path: 'router-location-go',
    title: 'Location.go(), no router navigation',
    description:
      "The click handler calls Location.go() to push the new URL, then sets a signal the page renders from. The router doesn't navigate: Location.go() doesn't notify it. All of it runs synchronously in the click task.",
    links: [{ label: 'Angular API: Location.go', url: 'https://angular.dev/api/common/Location#go' }],
  },
  {
    id: 'RT11b',
    library: 'Angular Router',
    path: 'router-location-replace-state',
    title: 'Location.replaceState(), no router navigation',
    description:
      'As RT11a, with Location.replaceState(): the URL changes but no history entry is added.',
    links: [{ label: 'Angular API: Location.replaceState', url: 'https://angular.dev/api/common/Location#replaceState' }],
  },
  {
    id: 'RT11c',
    library: 'Angular Router',
    path: 'router-history-push-state',
    title: 'Raw history.pushState(), no router navigation',
    description: "As RT11a, calling the browser's history.pushState() directly, bypassing Angular's Location.",
    links: [{ label: 'MDN: History.pushState()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/History/pushState' }],
  },
  {
    id: 'RT12',
    library: 'Angular Router',
    path: 'router-replace-url',
    title: 'router.navigate(…, { replaceUrl: true })',
    description:
      'As scenario 2, with replaceUrl: true, so the router replaces the history entry (replaceState) instead of pushing one. The call runs synchronously in the click task.',
    links: [
      { label: 'Angular API: NavigationBehaviorOptions.replaceUrl', url: 'https://angular.dev/api/router/NavigationBehaviorOptions#replaceUrl' },
      { label: 'Angular docs: navigateByUrl with replaceUrl', url: 'https://angular.dev/guide/routing/navigate-to-routes#routernavigatebyurl' },
    ],
  },
  {
    id: 'RT13',
    library: 'Angular Router',
    path: 'router-skip-location-change',
    title: 'Control: router.navigate(…, { skipLocationChange: true })',
    description:
      'As scenario 2, with skipLocationChange: true. The router renders the new page but never touches the URL, so there is no URL change and Chrome should report nothing.',
    instructions: 'Click between the pages. The URL stays put, so the panel should stay empty.',
    links: [
      { label: 'Angular API: NavigationBehaviorOptions.skipLocationChange', url: 'https://angular.dev/api/router/NavigationBehaviorOptions#skipLocationChange' },
    ],
    test: { kind: 'pages', expectNone: true },
  },
  {
    id: 'RT14',
    library: 'Angular Router',
    path: 'router-location-back',
    title: 'In-page Back button: Location.back()',
    description:
      "The Back button's click handler calls Location.back(), i.e. history.back(). The browser traverses asynchronously and fires popstate in a later task; the router navigates from its popstate listener (navigationTrigger 'popstate').",
    instructions: 'Click page B, then C, then Back twice. Every step should add one entry.',
    links: [
      { label: 'Angular API: Location.back', url: 'https://angular.dev/api/common/Location#back' },
      { label: 'Angular docs (v17, archived): goBack() with location.back()', url: 'https://v17.angular.io/tutorial/tour-of-heroes/toh-pt5#find-the-way-back' },
      { label: "Angular API: NavigationStart.navigationTrigger ('popstate')", url: 'https://angular.dev/api/router/NavigationStart#navigationTrigger' },
    ],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { click: 'nav-b', expect: ['/b'] },
        { click: 'nav-c', expect: ['/c'] },
        { click: 'back', expect: ['/b'] },
        { click: 'back', expect: ['/a'] },
      ],
    },
  },
  {
    id: 'RT15',
    library: 'Angular Router',
    path: 'router-browser-history',
    title: "Browser toolbar Back and Forward",
    description:
      "The browser's own Back and Forward buttons, no interaction with the page. The browser fires popstate and the router navigates from it. A user would expect each to count as a navigation; whether Chrome reports a traversal that no page interaction started is the question.",
    instructions: "Click page B and C, then use the browser's Back and Forward buttons.",
    links: [
      { label: "Angular API: NavigationStart.navigationTrigger ('popstate')", url: 'https://angular.dev/api/router/NavigationStart#navigationTrigger' },
      { label: 'Angular docs: back/forward and canceledNavigationResolution', url: 'https://angular.dev/guide/routing/customizing-route-behavior#handle-canceled-navigations' },
    ],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { click: 'nav-b', expect: ['/b'] },
        { click: 'nav-c', expect: ['/c'] },
        { history: 'back', expect: ['/b'] },
        { history: 'back', expect: ['/a'] },
        { history: 'forward', expect: ['/b'] },
      ],
    },
  },
  {
    id: 'RT16a',
    library: 'Angular Router',
    path: 'router-defer-immediate',
    title: 'Page content in @defer (on immediate)',
    description:
      "routerLinks to pages whose content is in a @defer (on immediate) block, with a text-free skeleton as @placeholder. The router renders the placeholder in the click's navigation; the trigger then imports the content's chunk (one per page) and renders it when the import resolves.",
    links: [DEFER, { label: 'Angular docs: on immediate', url: 'https://angular.dev/guide/templates/defer#immediate' }],
  },
  {
    id: 'RT16b',
    library: 'Angular Router',
    path: 'router-defer-idle',
    title: 'Page content in @defer (on idle)',
    description:
      'As RT16a, with @defer (on idle): Angular waits for a requestIdleCallback before importing the chunk and rendering the content.',
    links: [DEFER, { label: 'Angular docs: on idle', url: 'https://angular.dev/guide/templates/defer#idle' }],
  },
  {
    id: 'RT17',
    library: 'Angular Router',
    path: 'router-can-deactivate-dialog',
    title: 'canDeactivate guard with an in-page confirm dialog',
    description:
      'Leaving a page runs a canDeactivate guard that opens an in-page <dialog> and returns a promise. The first click starts the navigation and only opens the dialog; the URL changes once a second click, on Leave, resolves the promise. Stay resolves false and cancels. Which click does Chrome credit?',
    instructions: 'Click another page, then Leave in the dialog. One entry should follow Leave; none should follow Stay.',
    links: [
      { label: 'Angular docs: CanDeactivate guards', url: 'https://angular.dev/guide/routing/route-guards#candeactivate' },
      { label: 'Angular API: CanDeactivateFn', url: 'https://angular.dev/api/router/CanDeactivateFn' },
    ],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { click: 'nav-b', expect: [], label: 'click b (dialog opens)' },
        { click: 'confirm', expect: ['/b'], label: 'click Leave' },
        { click: 'nav-c', expect: [], label: 'click c (dialog opens)' },
        { click: 'cancel', expect: [], label: 'click Stay' },
        { click: 'nav-c', expect: [], label: 'click c (dialog opens)' },
        { click: 'confirm', expect: ['/c'], label: 'click Leave' },
      ],
    },
  },
  {
    id: 'F1',
    library: 'Angular forms',
    path: 'forms-reactive-submit',
    title: 'Reactive Forms: (ngSubmit) → HTTP → navigate',
    description:
      'A FormGroup form with three submit buttons. Clicking one makes the browser fire submit in the click task; the (ngSubmit) handler reads SubmitEvent.submitter, saves through HttpClient (/api/slow, 300 ms) and then calls router.navigate().',
    links: [
      { label: 'Angular docs: reactive forms, save form data with (ngSubmit)', url: 'https://angular.dev/guide/forms/reactive-forms#save-form-data' },
      { label: 'Angular API: FormGroupDirective.ngSubmit', url: 'https://angular.dev/api/forms/FormGroupDirective#ngSubmit' },
    ],
  },
  {
    id: 'F2',
    library: 'Angular forms',
    path: 'forms-reactive-enter',
    title: 'Reactive Forms: press Enter in a field to submit',
    description:
      "As F1, but submitted by pressing Enter in the text field (implicit submission): the browser fires submit in the keydown's task. The handler saves through HttpClient (/api/slow, 300 ms), then navigates to the next page.",
    instructions: 'Focus the Name field and press Enter. Each Enter should add one entry.',
    links: [
      { label: 'Angular docs: reactive forms, save form data with (ngSubmit)', url: 'https://angular.dev/guide/forms/reactive-forms#save-form-data' },
      { label: 'Angular API: FormGroupDirective.ngSubmit', url: 'https://angular.dev/api/forms/FormGroupDirective#ngSubmit' },
    ],
    test: {
      kind: 'steps',
      start: '/a',
      steps: [
        { press: 'Enter', into: 'name', expect: ['/b'] },
        { press: 'Enter', into: 'name', expect: ['/c'] },
        { press: 'Enter', into: 'name', expect: ['/a'] },
        { press: 'Enter', into: 'name', expect: ['/b'] },
      ],
    },
  },
  {
    id: 'F3',
    library: 'Angular forms',
    path: 'forms-value-changes-search',
    title: 'FormControl.valueChanges with debounceTime(300) → ?q=',
    description:
      "The classic Reactive Forms type-ahead: valueChanges.pipe(debounceTime(300), distinctUntilChanged()) calls router.navigate() with ?q=. Like 6a, debounceTime runs on RxJS's asyncScheduler. angular.dev has no page showing this (it only documents the signal debounced() and Signal Forms debounce()); the links are the valueChanges API and the archived Tour of Heroes search, which pipes a Subject the same way.",
    instructions: SEARCH_RESULTS,
    links: [
      { label: 'Angular API: AbstractControl.valueChanges', url: 'https://angular.dev/api/forms/AbstractControl#valueChanges' },
      { label: 'Angular docs (v17, archived): debounceTime(300), distinctUntilChanged()', url: 'https://v17.angular.io/tutorial/tour-of-heroes/toh-pt6#chaining-rxjs-operators' },
    ],
    test: { kind: 'search', perKey: false },
  },
  {
    id: 'F4',
    library: 'Angular forms',
    path: 'forms-ng-model-search',
    title: 'Template-driven [(ngModel)] + (ngModelChange) → ?q= per keystroke',
    description:
      'A template-driven search box: [(ngModel)] holds the query and (ngModelChange) calls router.navigate() with ?q= on every keystroke, synchronously in the input event.',
    instructions: SEARCH_RESULTS,
    links: [
      { label: 'Angular docs: template-driven forms, [(ngModel)]', url: 'https://angular.dev/guide/forms/template-driven-forms#bind-input-controls-to-data-properties' },
      { label: 'Angular docs: data flow in template-driven forms (ngModelChange)', url: 'https://angular.dev/guide/forms#data-flow-in-template-driven-forms' },
    ],
    test: { kind: 'search', perKey: true },
  },
  {
    id: 'F5',
    library: 'Angular forms',
    path: 'forms-radio-navigate',
    title: 'Radio group FormControl: valueChanges → navigate',
    description:
      "A radio group bound to one FormControl (formControlName on each radio). Clicking a radio fires change; the control's valueChanges subscription calls router.navigate() synchronously in the click task.",
    instructions: 'Pick a page. Each choice should add one entry.',
    links: [
      { label: 'Angular API: RadioControlValueAccessor with reactive forms', url: 'https://angular.dev/api/forms/RadioControlValueAccessor#using-radio-buttons-with-reactive-form-directives' },
      { label: 'Angular API: AbstractControl.valueChanges', url: 'https://angular.dev/api/forms/AbstractControl#valueChanges' },
    ],
  },
];
