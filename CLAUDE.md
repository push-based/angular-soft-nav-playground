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

App-wide settings are build variants, chosen at build time in `apps/web/src/variant.ts`: `zone`, `eager-url`, `view-transitions` and `platform-navigation`. `VARIANT=zone npm run build` builds `apps/web/dist-zone`, and `VARIANT=zone node tools/matrix.mjs` runs it. Logs of full runs go in `results/<build>.txt`; `node tools/results.mjs` turns them into RESULTS.md. The README summarises the findings. Library scenarios live in `scenarios/lib-<library>/` (`scenarios.ts`, `routes.ts`, `providers.ts`, `api.ts`), each reproducing a pattern from that library's docs and linking it. Keep scenario content near the top of the page: Chrome ignores paints below the fold, and the matrix flags off-screen pages. `npm run matrix` (`tools/matrix.mjs`) reads `/api/scenarios` and runs them all in installed Chrome; a scenario's `test` field says how. Update the README's results from its output. Soft navigations are on by default in current Chrome: don't add `--enable-features=SoftNavigationHeuristics` anywhere.

Open decisions: the final library list, and whether the SSR modes run under zone.js too. Not covered yet: clicks before hydration (event replay), incremental hydration.

## Stack

- Angular 22.3, built by [vite-plugin-ngp](https://push-based.github.io/vite-plugin-ngp/) (Vite compiles Angular one module at a time). The plugin runs on Angular 22.3 only, so don't bump Angular past what it supports.
- Scaffolded with `npm create @push-based/ngp -- --template app-ssr --monorepo`: one `package.json`, the app in `apps/web`, libraries in `libs/`. `npx ngp-generate library <name>` adds a library.
- `npm run dev`, `npm run build`, `npm test`. zone.js is only loaded in the `zone` variant (ngp's `polyfills`, which also rewrites async/await).

## UI

UI work follows `libs/design-system/README.md`. Use tokens from `libs/design-system/tokens.css` and the `.pb-*` classes in `libs/design-system/components/components.css`; never hard-code colors, spacing or radii.
