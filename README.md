# angular-soft-nav-playground

Which Angular navigations does Chrome see as soft navigations? This playground runs common ways of triggering a navigation in Angular and records whether Chrome reports each one, for the right URL, credited to the right interaction. [CLAUDE.md](CLAUDE.md) has the full scope.

Chrome reports a soft navigation when a user interaction leads to a same-document URL change and a paint. It connects the three by carrying the interaction's context through async work (`fetch`, `setTimeout`, `await` and so on; see the [WICG spec](https://wicg.github.io/soft-navigations/)). If the code that changes the URL runs in a task the interaction didn't start, the link is lost.

## Results

Chrome 158, zoneless Angular 22.3, production build, every interaction after hydration. `npm run matrix` reproduces this.

| # | Scenario | Result |
|---|---|---|
| 0 | Plain `routerLink` (baseline) | ✅ 4/4 |
| 1 | `routerLink` to lazy routes | ✅ 4/4 |
| 2 | `router.navigate()` in a `(click)` handler | ✅ 4/4 |
| 3 | Click → HTTP (300 ms) → `navigate()` | ✅ 4/4 |
| 4a | Async `canActivate` guard with HTTP | ✅ 4/4 |
| 4b | Resolver with HTTP | ✅ 4/4 |
| 5a | Polling started by the click (`timer(0, 500)` → status → `first(done)`) | ✅ 4/4 |
| 5b | Polling that was already running (app-wide `interval`, started at bootstrap) | ❌ 0/4 |
| 5c | NgRx: an effect polls after the click's action | ✅ 4/4 |
| 5d | NgRx: a poll started on `ROOT_EFFECTS_INIT` | ❌ 0/4 |
| 6a | Search synced to `?q=`, `debounceTime(300)` | ⚠️ 0/2: reported, but credited to the **first** keystroke, with a paint from **before** the URL changed |
| 6b | Search synced to `?q=`, every keystroke (control for 6a) | ✅ 2/2 |
| 7a | Page renders on `observeOn(animationFrameScheduler)` | ✅ 4/4 |
| 7b | RxAngular: page renders with `rxLet` (`normal` strategy) | ✅ 4/4 |
| 7c | RxAngular: `rxLet` while a live ticker keeps the scheduler busy | ✅ 4/4 |

What it shows so far:

- **Polling breaks detection when the poll didn't start from the click.** A poll the click starts (5a, 5c) is credited to the click, even 1.5 s and several `setInterval` ticks later. A poll that was already running (5b, 5d) never produces a soft navigation, with plain RxJS and with NgRx alike, although the URL changes and the page paints.
- **`debounceTime` credits the navigation to the wrong keystroke and the wrong paint.** RxJS runs `debounceTime` on `asyncScheduler`, which uses `setInterval` and reuses the interval while it's rescheduled ([`AsyncAction.ts`](https://github.com/ReactiveX/rxjs/blob/7.x/src/internal/scheduler/AsyncAction.ts)). The emission descends from the first keystroke of a burst. Chrome reports the soft navigation with that keystroke's `interactionId`, and its `paintTime` is the paint of the typed letter, ~400–600 ms before the URL changed. Without the debounce (6b), each keystroke gets its own correct entry.
- **Rendering on a scheduler didn't break detection** in these runs: `requestAnimationFrame` and RxAngular's `MessageChannel` scheduler both kept the click's context, adding about one frame to the paint. The busy-scheduler variant (7c) passed too; a heavier load might behave differently.

Not covered yet: zone.js, clicks before hydration (SSR event replay), the XHR backend, loading states during HTTP, and the rest of the libraries in CLAUDE.md.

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

Each scenario page links docs and source that use the same pattern (NgRx, RxAngular, TanStack Query, Apollo, Angular, RxJS), to show the patterns are the ones libraries teach.

## Layout

| Path                              | What it is                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| `apps/web/src/app/scenarios`      | One folder per scenario; `scenarios.ts` lists them with their descriptions and links          |
| `apps/web/src/app/soft-nav`       | The `soft-navigation` observer and the panel that shows its entries                          |
| `apps/web/src/server.ts`          | The Express server, with `/api/slow` and `/api/status` for the HTTP and polling scenarios     |
| `tools/matrix.mjs`                | The Playwright runner behind `npm run matrix`                                                 |
| `libs/design-system`              | The PushBased design system: tokens, `.pb-*` component classes and the logo                   |

Angular is compiled by [vite-plugin-ngp](https://push-based.github.io/vite-plugin-ngp/), which runs on Angular 22.3 only. The app was scaffolded with `npm create @push-based/ngp -- --template app-ssr --monorepo`.

## Sources

- [Soft navigations experiment](https://developer.chrome.com/docs/web-platform/soft-navigations-experiment) and the [final origin trial post](https://developer.chrome.com/blog/final-soft-navigations-origin-trial) (Chrome)
- [WICG soft-navigations explainer](https://github.com/WICG/soft-navigations) and [spec](https://wicg.github.io/soft-navigations/)
