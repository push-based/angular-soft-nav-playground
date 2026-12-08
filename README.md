# angular-soft-nav-playground

Which Angular navigations does Chrome see as soft navigations? This playground runs the navigation patterns that Angular, NgRx, NGXS, RxAngular, TanStack Query and Apollo Angular document, and records whether Chrome reports each one, for the right URL, credited to the right interaction. [CLAUDE.md](CLAUDE.md) has the full scope.

Chrome reports a soft navigation when a user interaction leads to a same-document URL change and a paint. It connects the three by carrying the interaction's context through async work (`fetch`, `setTimeout`, `await` and so on; see the [WICG spec](https://wicg.github.io/soft-navigations/)). If the code that changes the URL runs in a task the interaction didn't start, the link is lost.

## Results

Chrome 158, zoneless Angular 22.3, production build, 1280×720 viewport, every interaction after hydration. `npm run matrix` reproduces this; each scenario page links the docs its pattern comes from.

### What breaks it

1. **A poll that was already running before the click.** The click only records what it's waiting for, and a later tick of the existing poll navigates. Chrome never reports these, in every library:

   | | Pattern | Result |
   |---|---|---|
   | 5b | RxJS: app-wide `interval(1000)`, started at bootstrap | ❌ 0/4 |
   | 5d | NgRx Effects: poll started on `ROOT_EFFECTS_INIT` | ❌ 0/4 |
   | N3 | NgRx SignalStore: `withHooks({ onInit })` feeds an `rxMethod` with `interval` | ❌ 0/4 |
   | R4 | RxAngular: `rxState().connect(interval(1000))` | ❌ 0/4 |
   | T4a | TanStack Query: `injectQuery` with `refetchInterval`, polling since render | ❌ 0/4 |
   | G4 | Apollo Angular: `watchQuery({ pollInterval })`, polling since render | ❌ 0/4 |

   The same polls started *by* the click are all reported: 5a (RxJS `timer`), 5c (NgRx effect), T3 (TanStack `enabled` flips on click), G3 (Apollo `startPolling` after the click's mutation). T4b is the interesting one: a TanStack poll that was already running, but the click's mutation calls `invalidateQueries`, which makes TanStack recreate its `refetchInterval` timer from the click's async work, so it's reported (✅ 4/4, ~2 s).

2. **Debounced search synced to the URL.** A soft navigation is reported, but its `paintTime` is the paint of the typed character, 300–470 ms *before* the URL changed, though the results repaint, on screen, after it. Which keystroke gets the credit depends on the debounce:

   | | Pattern | Credited to | Result |
   |---|---|---|---|
   | 6a | RxJS `debounceTime(300)` | first keystroke | ⚠️ |
   | N4 | NgRx SignalStore `rxMethod` with `debounceTime(300)` (the docs' book search) | first keystroke | ⚠️ |
   | X5 | NGXS debouncing-actions recipe (`ofActionDispatched` + `debounceTime`) | first keystroke | ⚠️ |
   | A3 | Angular `debounced()` signal | last keystroke | ⚠️ |
   | A4 | Signal Forms `debounce()` in the schema | last keystroke | ⚠️ |
   | 6b | Control: navigate on every keystroke | each keystroke | ✅ |

   RxJS runs `debounceTime` on `asyncScheduler`, which reuses one `setInterval` while it's rescheduled ([`AsyncAction.ts`](https://github.com/ReactiveX/rxjs/blob/7.x/src/internal/scheduler/AsyncAction.ts)), so the emission descends from the first keystroke. Angular's debounces restart a `setTimeout` per keystroke, so they descend from the last.

3. **New content that renders below the fold.** Chrome only counts paints in the viewport. A5 first failed 0/4 because its form pushed the new page to 745 px on a 720 px viewport; on a taller viewport the same click is reported. Every scenario now keeps its content near the top, and the matrix flags any page that renders off screen.

### What works

Everything where the async work that ends in `navigate()` starts from the click, however long it takes:

| | Library | Pattern | Result |
|---|---|---|---|
| 0 | Angular Router | Plain `routerLink` (baseline) | ✅ 4/4 |
| 1 | Angular Router | `routerLink` to lazy routes | ✅ 4/4 |
| 2 | Angular Router | `router.navigate()` in a `(click)` handler | ✅ 4/4 |
| 3 | Angular Router | Click → HTTP (300 ms) → `navigate()` | ✅ 4/4 |
| 4a | Angular Router | Async `canActivate` guard with HTTP | ✅ 4/4 |
| 4b | Angular Router | Resolver with HTTP | ✅ 4/4 |
| 5a | RxJS | Poll started by the click (`timer(0, 500)` → status → `first(done)`) | ✅ 4/4 |
| 5c | NgRx | Effect polls after the click's action | ✅ 4/4 |
| 7a | RxJS | Page renders on `observeOn(animationFrameScheduler)` | ✅ 4/4 |
| 7b | RxAngular | Page renders with `rxLet` (`normal` strategy) | ✅ 4/4 |
| 7c | RxAngular | `rxLet` while a live ticker keeps the scheduler busy | ✅ 4/4 |
| A1 | Angular signals | Click sets a signal, an `effect()` navigates | ✅ 4/4 |
| A2 | Angular signals | Click changes an `httpResource()` param, an `effect()` navigates when it loads | ✅ 4/4 |
| A5 | Angular forms | Signal Forms `submit()` → HttpClient → `navigate()` | ✅ 4/4 |
| A6 | Native Observable | `element.when('click')` → `navigate()` | ✅ 4/4 |
| A7 | Native Observable | `when('click').switchMap(fetch)` → `navigate()` | ✅ 4/4 |
| N1 | NgRx | SignalStore `rxMethod` called from the click, HTTP, `tapResponse` navigates | ✅ 4/4 |
| N2 | NgRx | Same, but the `rxMethod` is fed by a state signal the click patches | ✅ 4/4 |
| N5 | NgRx | SignalStore Events plugin: `injectDispatch` → handler → HTTP → handler navigates | ✅ 4/4 |
| N6 | NgRx | Effects: Login → HTTP → LoginSuccess → navigating effect | ✅ 4/4 |
| X1 | NGXS | Router plugin's `Navigate` action | ✅ 4/4 |
| X2 | NGXS | `@Action` with HTTP, then `ctx.dispatch(new Navigate(...))` | ✅ 4/4 |
| X3 | NGXS | `store.dispatch(...).subscribe(() => router.navigate(...))` | ✅ 4/4 |
| X4 | NGXS | App-wide `ofActionSuccessful` listener navigates after the click's HTTP action | ✅ 4/4 |
| R1 | RxAngular | `rxActions` → `rxEffects` navigates | ✅ 4/4 |
| R2 | RxAngular | `rxActions` `onSave` with `exhaustMap(http)` → navigate | ✅ 4/4 |
| R3 | RxAngular | `rxState().connect(http)`, `rxEffects` navigates on the state change | ✅ 4/4 |
| T1 | TanStack Query | `injectMutation` → `onSuccess` navigates | ✅ 4/4 |
| T2 | TanStack Query | `await mutateAsync()` with `invalidateQueries` in `onSuccess`, then navigate | ✅ 4/4 |
| T3 | TanStack Query | Click enables a `refetchInterval` query; an `effect()` navigates when the job completes | ✅ 4/4 |
| T4b | TanStack Query | Poll already running, but the click's mutation calls `invalidateQueries` | ✅ 4/4 |
| G1 | Apollo Angular | `mutate()` → navigate | ✅ 4/4 |
| G2 | Apollo Angular | `mutate()` with `refetchQueries` + `awaitRefetchQueries` → navigate | ✅ 4/4 |
| G3 | Apollo Angular | Click's mutation calls `startPolling`; navigate when done | ✅ 4/4 |

Angular's own scheduling (signals, `effect()`, zoneless change detection), `requestAnimationFrame`, RxAngular's `MessageChannel` scheduler, NgRx's and NGXS's synchronous dispatch, promises and `fetch` all keep the click's context.

Not covered yet: zone.js, clicks before hydration (SSR event replay), the XHR backend, loading states during HTTP, NgRx router-store and ComponentStore, and TanStack prefetching (no Angular docs page).

## Run it

You need Node 26 or later, and Google Chrome installed for the matrix. Soft navigations are on by default in current Chrome; no flags.

| Command          | What it does                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| `npm install`    | Installs the dependencies                                                                      |
| `npm run dev`    | Starts the dev server for `apps/web`, rendering on the server with hydration                   |
| `npm run build`  | Builds `apps/web` into `apps/web/dist/` and prerenders it                                      |
| `npm start`      | Serves the build with Express                                                                  |
| `npm test`       | Runs the specs under Vitest                                                                    |
| `npm run matrix` | Builds, starts the server, and runs every scenario in Chrome with Playwright, printing the results |

`node tools/matrix.mjs polling` runs only the scenarios whose path contains `polling`; `HEADED=1` shows the browser. On any page of the app, the panel at the bottom right lists the soft navigations Chrome has reported.

Each scenario page links, under “About this scenario”, the docs and source its pattern comes from, to show these are the patterns the libraries teach. `node tools/matrix.mjs NgRx` runs one library, `node tools/matrix.mjs N3` one scenario.

## Layout

| Path                              | What it is                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| `apps/web/src/app/scenarios`      | The first scenarios, one folder each; `scenarios.ts` is the registry of every scenario          |
| `apps/web/src/app/scenarios/lib-*`| One folder per library: `scenarios.ts`, `routes.ts`, `providers.ts`, `api.ts` and components  |
| `apps/web/src/app/soft-nav`       | The `soft-navigation` observer and the panel that shows its entries                          |
| `apps/web/src/server.ts`          | The Express server: `/api/slow`, `/api/status`, `/api/scenarios`, and each library's `api.ts`  |
| `tools/matrix.mjs`                | The Playwright runner behind `npm run matrix`                                                 |
| `libs/design-system`              | The PushBased design system: tokens, `.pb-*` component classes and the logo                   |

Angular is compiled by [vite-plugin-ngp](https://push-based.github.io/vite-plugin-ngp/), which runs on Angular 22.3 only. The app was scaffolded with `npm create @push-based/ngp -- --template app-ssr --monorepo`.

## Sources

- [Soft navigations experiment](https://developer.chrome.com/docs/web-platform/soft-navigations-experiment) and the [final origin trial post](https://developer.chrome.com/blog/final-soft-navigations-origin-trial) (Chrome)
- [WICG soft-navigations explainer](https://github.com/WICG/soft-navigations) and [spec](https://wicg.github.io/soft-navigations/)
