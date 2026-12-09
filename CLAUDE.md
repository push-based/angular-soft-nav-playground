# angular-soft-nav-playground

A playground that tests which Angular navigation patterns Chrome's soft-navigation detection sees, and which it misses. It's the basis for a demo for Google's partner engineering team.

## The problem

Chrome reports a soft navigation when a user interaction leads to a URL change (History or Navigation API) and then a DOM change that paints. It links the three through the async work that descends from the interaction. If `navigate()` runs in a task that didn't come from the click, for example a poll or a timer that already existed, Chrome reports nothing. The polling case has been seen to fail in a real app; the rest of the matrix is still to be measured.

## Scope (agreed so far)

Dimensions of the scenario matrix:

- **A. Change detection:** zone.js and zoneless. Maybe zone.js with `eventCoalescing: true` (undecided).
- **B. What triggers the navigation:** Angular Router (`routerLink`, `navigate()`), signals (`effect()`, `resource()`, `httpResource()`, interop), NgRx Store + Effects and router-store, NgRx SignalStore and ComponentStore, NGXS router plugin, RxAngular, TanStack Query (`refetchInterval`), native Observable (`EventTarget.when()`). The list isn't final.
- **C. Between the click and `navigate()`:** sync, microtask, timers started by the click (`debounceTime`, `auditTime`, `throttleTime`, `delay`), timers that already existed (`interval` polling, `bufferTime`, `windowTime`, `sampleTime`), combining with an existing stream (`combineLatest`, `withLatestFrom`, `concatLatestFrom`), `animationFrameScheduler`, HTTP first.
- **D. Router internals:** lazy routes, async guards and resolvers, `urlUpdateStrategy` deferred vs eager, `withViewTransitions()`.
- **E. Rendering mode:** CSR, SSR + hydration, SSR + `withEventReplay()`, incremental hydration. Each SSR mode is clicked both before and after hydration.

Every pattern in C runs with plain RxJS; each library runs only with the patterns people use with it; both change-detection modes run everything.

A result is **detected** (a `soft-navigation` entry with the right URL), **missed** (no entry), or **wrong** (wrong URL, duplicate, or the wrong interaction).

Built so far, all registered in `apps/web/src/app/scenarios/scenarios.ts`:
- scenarios 0–7c
- the library sweep (A*, N*, X*, R*, T*, G*)
- `lib-router` (RT* router approaches, F* forms)
- `lib-timing` (P* async primitives, O* RxJS operators)
- `lib-native-observable` (NO*, the whole WICG Observable API)

App-wide settings are build variants, chosen at build time in `apps/web/src/variant.ts`: `zone`, `eager-url`, `view-transitions` and `platform-navigation`. `VARIANT=zone npm run build` builds `apps/web/dist-zone`, and `VARIANT=zone node tools/matrix.mjs` runs it. Logs of full runs go in `results/<build>.txt`; `node tools/results.mjs` turns them into RESULTS.md and `results/summary.json`, which the app bundles at build time for its result views (home page grid, sidebar flags, the verdict on each scenario). The README summarises the findings; the home page's tour and rule (`apps/web/src/app/findings.ts`) repeat the main ones, and `findings.spec.ts` fails when a result they name differs from the summary, so update both when a result changes. Library scenarios live in `scenarios/lib-<library>/` (`scenarios.ts`, `routes.ts`, `providers.ts`, `api.ts`), each reproducing a pattern from that library's docs and linking it. Each scenario shows its code below the page: mark the lines from the interaction to `navigate()` with `// #region snippet: <path>[, <path>…]` … `// #endregion` (HTML comments in a template), and end the line that decides the result with `// snippet: highlight`. `apps/web/vite/scenario-snippets.ts` highlights them at build time. Keep scenario content near the top of the page: Chrome ignores paints below the fold, and the matrix flags off-screen pages. The scenario header (`scenario-shell.ts`) has a fixed set of lines for that reason: put new things on an existing line (the compare links sit on the tags' line, the recorded steps on the verdict line) or below the page (the code, the previous and next links). Scenarios worth comparing are `[detected, not detected]` pairs in `scenarios/pairs.ts`; `pairs.spec.ts` checks them against the summary. `npm run matrix` (`tools/matrix.mjs`) reads `/api/scenarios` and runs them all in installed Chrome; a scenario's `test` field says how. Every step also checks that the page shows what it should (the page card for `/b`, `?tab=b`, `#b` or `(panel:b)`, the query in a search's `result-count`), so new scenarios need those test ids; a page that doesn't is 💥 broken and the run exits 1. Update the README's results from its output. `npm run e2e` (`e2e/`) runs the same steps through `tools/runner.mjs` and fails when a step's verdict differs from `results/summary.json`, or when a step that should navigate doesn't meet the heuristic (its interaction reached the page, a same-document URL change to the expected URL, new content on screen after it). `.github/workflows/check.yml` runs the tests and the e2e suite for every build (`E2E_SHARD=n/4`) on every pull request. A change to a scenario or its result means rerunning the matrix for every affected build and committing the logs, RESULTS.md and summary.json with it. Soft navigations are on by default in current Chrome: don't add `--enable-features=SoftNavigationHeuristics` anywhere.

Open decisions: the final library list, and whether the SSR modes run under zone.js too. Not covered yet: clicks before hydration (event replay), incremental hydration.

## Stack

- Angular 22.3, built by [vite-plugin-ngp](https://push-based.github.io/vite-plugin-ngp/) (Vite compiles Angular one module at a time). The plugin runs on Angular 22.3 only, so don't bump Angular past what it supports.
- Scaffolded with `npm create @push-based/ngp -- --template app-ssr --monorepo`: one `package.json`, the app in `apps/web`, libraries in `libs/`. `npx ngp-generate library <name>` adds a library.
- `npm run dev`, `npm run build`, `npm test`. zone.js is only loaded in the `zone` variant (ngp's `polyfills`, which also rewrites async/await).
- The API the scenarios call is one [Hono](https://hono.dev) app, `apps/web/src/api/api.ts` plus each library's `api.ts`. `apps/web/src/server.ts` serves it with the Angular app from Node (dev server, `npm start`, the matrix); `apps/web/src/worker.ts` serves it on Cloudflare Workers. Keep handlers stateless: per-browser lists live in a cookie (`apps/web/src/api/state.ts`), since Worker isolates share no memory.
- The public demo runs on Cloudflare Workers (`wrangler.jsonc`): static assets for the prerendered pages, the Worker for the API and the client-rendered pages. Every build is its own Worker: `angular-soft-nav-playground` for the default build, `angular-soft-nav-playground-<variant>` (a wrangler env) for each variant; the header's build switcher opens the current page in another (`deploymentOf` in `results.ts`). `npm run deploy` deploys the default build by hand, `VARIANT=zone npm run deploy` a variant, `npm run deploy:all` all of them; `.github/workflows/deploy.yml` deploys every build on each push to `main`. `BASE_URL=<url> node tools/matrix.mjs` runs the matrix against a running deployment.

## UI

UI work follows `libs/design-system/README.md`. Use tokens from `libs/design-system/tokens.css` and the `.pb-*` classes in `libs/design-system/components/components.css`; never hard-code colors, spacing or radii. The app's own layout and shared pieces (shell, chips, verdict pills, inspector) are the `.ui-*` classes in `apps/web/src/ui.css`, built from the same tokens. Nothing in the shell may repaint when a scenario navigates: Chrome could credit that paint to the click and hide a real miss. The only router hooks are the sidebar's one-time scroll after page load and the scenario's code below the page, which changes only when the scenario does.

The soft navigations panel (`apps/web/src/app/soft-nav`) is the one part that draws after a navigation. It lists every same-document URL change with a live verdict (detected, missed, wrong, no paint), judged in `soft-nav-rows.ts` the way the runner judges a step. Keep it unable to change a result: the recorders in `soft-nav-log.ts` only read, and the rows are drawn with plain DOM calls (`soft-nav-draw.ts`, styled in `ui.css`) from a timer that starts with the page, outside Angular. Never draw it from a signal, a template binding or a listener: a render the click scheduled could flush it, and Chrome would count that paint. `e2e/panel.e2e.mjs` checks the rows on three scenarios and that Chrome doesn't credit a timer that was already running.
