# angular-soft-nav-playground

Which Angular navigations does Chrome see as soft navigations? This playground runs common ways of triggering a navigation in Angular (the Router, signals, NgRx, NGXS, RxAngular, TanStack Query, native Observables, with timers, polling, SSR and event replay) and records whether Chrome reports each one. [CLAUDE.md](CLAUDE.md) has the scope.

The scenarios aren't built yet; the app is the shell they'll go into.

## Run it

You need Node 26 or later.

| Command         | What it does                                                                          |
| --------------- | ------------------------------------------------------------------------------------- |
| `npm install`   | Installs the dependencies                                                             |
| `npm run dev`   | Starts the dev server for `apps/web`, rendering on the server with hydration          |
| `npm run build` | Builds `apps/web` into `apps/web/dist/` and prerenders it                             |
| `npm start`     | Serves the build with Express                                                          |
| `npm test`      | Runs the specs under Vitest                                                           |

## Layout

| Path                  | What it is                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `apps/web`            | The Angular app, built by [vite-plugin-ngp](https://push-based.github.io/vite-plugin-ngp/)      |
| `libs/design-system`  | The PushBased design system: tokens, `.pb-*` component classes and the logo                     |

Angular is compiled by vite-plugin-ngp, which runs on Angular 22.3 only. The app was scaffolded with `npm create @push-based/ngp -- --template app-ssr --monorepo`; [Creating an app](https://push-based.github.io/vite-plugin-ngp/creating-an-app/) describes each file.
