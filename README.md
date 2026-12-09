# angular-soft-nav-playground

Which Angular navigations does Chrome see as soft navigations? This playground runs the navigation patterns that Angular (Router, forms, signals), NgRx, NGXS, RxAngular, TanStack Query and Apollo Angular document, plus every common async hop between a click and `navigate()`, the RxJS operators people put there, and the whole native Observable API, and records whether Chrome reports each one, for the right URL, credited to the right interaction. [CLAUDE.md](CLAUDE.md) has the full scope.

Chrome reports a soft navigation when a user interaction leads to a same-document URL change and a paint. It connects the three by carrying the interaction's context through async work (`fetch`, `setTimeout`, `await` and so on; see the [WICG spec](https://wicg.github.io/soft-navigations/)). If the code that changes the URL runs in a task the interaction didn't start, the link is lost.

## Results

Chrome 158, Angular 22.3, production build with SSR and hydration, 1280×720 viewport, every interaction after hydration. There are 147 scenarios, each run in five builds. Each build ran once; the five ran in parallel.

- [RESULTS.md](RESULTS.md) has the full table, generated from the logs in `results/`.
- Each scenario page links, under "About this scenario", the docs its pattern comes from.
- A scenario with a counterpart (the same pattern, written the way Chrome detects and the way it doesn't) links it in its header: 5b links 5a, P24 links P25. The header also shows the recorded run step by step, and the links below the page step to the previous and next scenario.
- The app's home page has a six-stop tour through the scenarios below, the rule as a list of linked scenarios, and one mark per scenario for the build you're in.

### The rule

Chrome carries an interaction's context into async work that is *scheduled or awaited* while the interaction's task runs. The context is captured when the callback or promise reaction is registered, not when the result arrives.

**Keeps the context** (zoneless, [P*](RESULTS.md#async-primitives)):
- microtasks, promise reactions and `await`
- `setTimeout`, `setInterval` and `requestAnimationFrame` started by the click
- `requestIdleCallback`, and `scheduler.postTask` / `scheduler.yield()` at any priority
- `MessageChannel` and `window.postMessage`
- `fetch`, `XMLHttpRequest` and `crypto.subtle`
- `MutationObserver`
- the update callback of `document.startViewTransition()`
- dynamic `import()`

**Loses the context:** callbacks fired by an event source the click didn't schedule:
- a timer or interval that was already running
- a Worker's reply (P19)
- an IndexedDB success event (P20)
- a Web Locks callback (P22)
- `BroadcastChannel` (P13b)
- any RxJS emission that originates in one of those

**What that means:**
- **The mitigation.** Create a promise in the click handler and `await` it there. The continuation keeps the click's context even when a foreign task resolves the promise:
  - P25: a promise resolved by an interval that was already running
  - O21: `await firstValueFrom(subject)` on a subject fed by an existing interval
  - P19b: a Worker awaited Comlink-style
  - P20b: IndexedDB awaited idb-style
  - P22b: `await navigator.locks.request()`

  All of them are ✅ 4/4, while their callback or subscribe twins (P24, P26, O22, P19, P20, P22) are ❌ 0/4. This holds in zoneless apps only; see zone.js below.
- **The flip side.** A promise awaited *before* the click is credited to whatever set the `await` up, never to the click:
  - An `await el.when('click').first()` loop started at page load (NO6, and NO7 with `find()`) is ❌ 0/4. The same happens with a plain `addEventListener({ once: true })` promise.
  - A `canDeactivate` guard waiting on an in-page "Leave?" dialog (RT17) is reported, but credited to the click that opened the dialog, ~4 s earlier, not to "Leave" (⚠️).

### What breaks it

1. **A poll that was already running before the click.** The click only records what it waits for, and a later tick of the existing poll navigates. Chrome never reports these, in any library:

   | | Pattern | Result |
   |---|---|---|
   | 5b | RxJS: app-wide `interval(1000)`, started at bootstrap | ❌ 0/4 |
   | 5d | NgRx Effects: poll started on `ROOT_EFFECTS_INIT` | ❌ 0/4 |
   | N3 | NgRx SignalStore: `withHooks({ onInit })` feeds an `rxMethod` with `interval` | ❌ 0/4 |
   | R4 | RxAngular: `rxState().connect(interval(1000))` | ❌ 0/4 |
   | T4a | TanStack Query: `refetchInterval`, polling since render | ❌ 0/4 |
   | G4 | Apollo Angular: `watchQuery({ pollInterval })`, polling since render | ❌ 0/4 |
   | NO11 | Native Observable: an interval `Observable` subscribed at init | ❌ 0/4 |
   | P24, P26 | A plain `setInterval` from init, checking a flag or calling a registered callback | ❌ 0/4 |
   | O8, O9 | `sampleTime(300)`, `bufferTime(300)`: their timers run from subscription | ❌ 0/4 |
   | O18 | `zip(clicks, interval)`: emits on the interval's tick | ❌ 0/4 |
   | O22, O24 | `take(1)` on a subject fed by an existing interval, or on a `share()`d interval | ❌ 0/4 |

   The same polls started *by* the click are all reported: 5a, 5c, T3, G3 and NO10.

   T4b is the exception: a TanStack poll that was already running, where the click's mutation calls `invalidateQueries`. TanStack then recreates its timer from the click's async work, so Chrome reports it (✅).

2. **Debounced search synced to the URL.** A soft navigation is reported, but its `paintTime` is the paint of the typed character, 300–470 ms *before* the URL changed. Which keystroke gets the credit depends on the debounce:

   | | Pattern | Credited to | Result |
   |---|---|---|---|
   | 6a | RxJS `debounceTime(300)` | first keystroke | ⚠️ |
   | N4 | NgRx SignalStore `rxMethod` with `debounceTime(300)` (the docs' book search) | first keystroke | ⚠️ |
   | X5 | NGXS debouncing-actions recipe | first keystroke | ⚠️ |
   | F3 | Reactive Forms `valueChanges.pipe(debounceTime(300))` | first keystroke | ⚠️ |
   | A3 | Angular `debounced()` signal | last keystroke | ⚠️ |
   | A4 | Signal Forms `debounce()` in the schema | last keystroke | ⚠️ |
   | NO9 | Native Observable: `switchMap` to a `new Observable` wrapping `setTimeout` | last keystroke | ⚠️ |
   | 6b, F4 | Control: navigate on every keystroke | each keystroke | ✅ |

   RxJS runs `debounceTime` on `asyncScheduler`, which reuses one `setInterval` while it's rescheduled ([`AsyncAction.ts`](https://github.com/ReactiveX/rxjs/blob/7.x/src/internal/scheduler/AsyncAction.ts)). So the emission descends from the first keystroke. The other debounces restart a `setTimeout` per keystroke, so they descend from the last.

3. **New content that renders below the fold.** Chrome only counts paints in the viewport. A5 first failed 0/4 because its form pushed the new page to 745 px on a 720 px viewport. Every scenario now keeps its content near the top, and the matrix flags any page that renders off screen (🚫).

4. **The reported paint isn't always the new content.** Chrome takes the first contentful paint after the interaction, whatever it is:
   - **F1:** Angular adds `ng-submitted` to a reactive form in the click task, and that repaint comes before the URL change (⚠️ on the first submit).
   - **RT7a:** a "Loading…" placeholder is taken instead of the data.
   - **RT7c:** a `routerLinkActive` class change on the clicked link is taken, ~500 ms before the data. This one passes the matrix, but the paint time it reports is the link's restyle.
   - **RT7b:** a skeleton without text isn't contentful, so Chrome waits for the data.

### Build variants

App-wide settings are separate builds (`apps/web/src/variant.ts`), one column each in RESULTS.md. Every scenario that passes in the default zoneless build also passes in each variant, except:

| Build | What changes |
|---|---|
| `zone`: zone.js, `eventCoalescing: true`, async/await downleveled | **The await mitigation stops working.** P19b, P20b, P25, O21 and NO13 go from ✅ to ❌. zone.js replaces `Promise` with `ZoneAwarePromise`, which runs reactions from its own microtask queue. The continuation then takes the context of the task that *resolved* the promise. That's consistent with RT17 flipping to ✅: under zone.js the "Leave" click gets the credit. **Native Observable breaks:** `Observable.from()`, `switchMap()` and `flatMap()` reject zone.js's `Promise` ("Cannot convert value to an Observable…"), so NO2, NO3, NO4 and NO12 never navigate (💥). That's a zone.js / Observable API incompatibility, not a soft-navigation result. |
| `eager-url`: `urlUpdateStrategy: 'eager'` | No difference. |
| `view-transitions`: `withViewTransitions()` | Navigations that change the URL ~10 ms after the input paint are reported with a paint ~1 ms before the URL change. That covers per-keystroke search (6b, F4), NO5's confirming clicks, and some or all steps of T2 and G2 (how many varies between runs). The strict check marks them ⚠️. The paint is stamped at the start of the frame that applies the URL change (0–1 ms before it locally, up to 12 ms on slower CI runners), and whether that frame or the next is reported changes from run to run, so the e2e suite counts a paint up to one frame (16 ms) before the URL change as detected. This looks like the transition's paint racing the URL update, not a lost navigation. |
| `platform-navigation`: `withExperimentalPlatformNavigation()` | **Per-keystroke search breaks** (6b, F4, 💥): only the first keystroke of each burst navigates, so the URL and the results stay at `?q=s` while the box says "swi". Chrome reports that first navigation correctly. NO16's second Enter searches for "tchswi": the typed text lands in front of the previous query (💥). These are router or app behaviour in this build, not soft-navigation results. |

Not covered yet:
- clicks before hydration (SSR event replay)
- incremental hydration
- NgRx router-store and ComponentStore
- gestures (drag or swipe)
- the TanStack prefetching patterns, which have no Angular docs page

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
| `VARIANT=zone npm run build` | Builds a variant into `apps/web/dist-zone/`: `zone`, `eager-url`, `view-transitions` or `platform-navigation` |
| `VARIANT=zone node tools/matrix.mjs > results/zone.txt` | Runs the matrix on that build and saves the log |
| `node tools/results.mjs` | Turns the logs in `results/` into RESULTS.md |
| `npm run e2e` | Runs every scenario on the build (`VARIANT=zone npm run e2e` for a variant) and fails if a result differs from `results/summary.json`, or if a step that should navigate doesn't meet the soft-navigation heuristic |

`node tools/matrix.mjs polling` runs only the scenarios whose path contains `polling`; `HEADED=1` shows the browser.

### The soft navigations panel

On every page of the app, the panel on the right (a sheet at the bottom on phones) lists each navigation as you make it, newest first, with what Chrome made of it:

| | Verdict | Meaning |
|---|---|---|
| ✓ | Detected | Chrome reported it, with a paint from after the URL change. |
| ✕ | Missed | The URL changed and new content rendered, but Chrome reported nothing. |
| ! | Wrong | Chrome reported it with a paint from before the URL change, or credited an interaction other than the last one before the URL change. |
| – | No paint | The URL changed and nothing new appeared on screen, so there was nothing to report. |

Each row lists the chain in time order, timed from its first step: the interaction, the URL change, the new content on screen, and the paint Chrome counted. A miss shows up about a second after the page changes, once Chrome has had time to report.

The panel records what `tools/runner.mjs` records for the matrix: trusted clicks and keys, same-document URL changes, new content in the scenario's page, and Chrome's `soft-navigation` entries. It can't change a result:

- The recorders only read. They never write the DOM.
- The rows are drawn with plain DOM calls from a timer that starts with the page, outside Angular's change detection. In Chrome 158, when a click changes the URL and the DOM is then written by a `setInterval` that was already running, or by a `PerformanceObserver` callback, no soft navigation is reported. Written by a timer the click started, it is. `e2e/panel.e2e.mjs` checks this in every build.

### E2E

`npm run e2e` (`e2e/soft-navigation.e2e.mjs`) runs the same steps as the matrix and checks each one two ways:

1. **The heuristic's conditions held**, measured in the page without asking Chrome: the step's click or keystroke reached the page, the URL changed in the same document to the expected URL, and new content appeared on screen after that URL change. Chrome has to report a navigation like that, so a miss is Chrome's, not a broken scenario's.
2. **Chrome's verdict is the documented one**: detected, missed, wrong, stuck or off screen, step by step, as in `results/summary.json` (the data behind RESULTS.md and this README).

`.github/workflows/check.yml` runs it on every pull request and push to `main`, for each of the five builds in four shards, in the Chrome stable the runner ships. Each step also has to render what it asked for (the page card or the search query); a page that doesn't is 💥 broken. When a result changes for a real reason (a new Chrome, a fixed scenario), rerun the matrix for that build and commit the new logs and the regenerated RESULTS.md and summary. The matrix log also flags a step that misses the heuristic with `↳ heuristic not met`. `E2E_FILTER=polling` and `E2E_SHARD=2/4` narrow a local run.

Each scenario page links, under “About this scenario”, the docs and source its pattern comes from, to show these are the patterns the libraries teach. `node tools/matrix.mjs NgRx` runs one library, `node tools/matrix.mjs N3` one scenario.

## Layout

| Path                              | What it is                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| `apps/web/src/app/scenarios`      | The first scenarios, one folder each; `scenarios.ts` is the registry of every scenario          |
| `apps/web/src/app/scenarios/lib-*`| One folder per library or group (`lib-router`, `lib-timing`, `lib-native-observable`, …): `scenarios.ts`, `routes.ts`, `providers.ts`, `api.ts` and components |
| `apps/web/src/app/scenarios/pairs.ts` | Scenarios to compare: [detected, not detected] pairs, linked from each scenario's header |
| `apps/web/src/variant.ts`         | The build variants: zone.js or zoneless, and app-wide router features                        |
| `apps/web/src/app/findings.ts`    | The home page's tour and rule; `findings.spec.ts` checks every result they name against `results/summary.json` |
| `results/`, `RESULTS.md`          | Matrix logs per build, and the table generated from them                                      |
| `apps/web/src/app/soft-nav`       | The soft navigations panel: the recorder, the verdict per navigation (`soft-nav-rows.ts`) and the drawing |
| `apps/web/src/server.ts`          | The Express server: `/api/slow`, `/api/status`, `/api/scenarios`, and each library's `api.ts`  |
| `tools/runner.mjs`                | Drives a scenario in Chrome and judges each step: Chrome's verdict and the heuristic's conditions |
| `tools/matrix.mjs`                | Prints the matrix log behind `npm run matrix`                                                 |
| `e2e/`                            | The e2e suite behind `npm run e2e`: checks every step against `results/summary.json`, and the panel's rows |
| `tools/results.mjs`               | Generates RESULTS.md from `results/*.txt`                                                     |
| `libs/design-system`              | The PushBased design system: tokens, `.pb-*` component classes and the logo                   |

Angular is compiled by [vite-plugin-ngp](https://push-based.github.io/vite-plugin-ngp/), which runs on Angular 22.3 only. The app was scaffolded with `npm create @push-based/ngp -- --template app-ssr --monorepo`.

## Sources

- [Soft navigations experiment](https://developer.chrome.com/docs/web-platform/soft-navigations-experiment) and the [final origin trial post](https://developer.chrome.com/blog/final-soft-navigations-origin-trial) (Chrome)
- [WICG Observable spec](https://wicg.github.io/observable/) and [explainer](https://github.com/WICG/observable)
- [WICG soft-navigations explainer](https://github.com/WICG/soft-navigations) and [spec](https://wicg.github.io/soft-navigations/)
