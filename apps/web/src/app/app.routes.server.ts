import { RenderMode, type ServerRoute } from '@angular/ssr';
import { serverRoutes as angular } from './scenarios/lib-angular/routes';
import { serverRoutes as apollo } from './scenarios/lib-apollo/routes';
import { serverRoutes as ngrx } from './scenarios/lib-ngrx/routes';
import { serverRoutes as ngxs } from './scenarios/lib-ngxs/routes';
import { serverRoutes as rxAngular } from './scenarios/lib-rx-angular/routes';
import { serverRoutes as tanstackQuery } from './scenarios/lib-tanstack-query/routes';


export const serverRoutes: ServerRoute[] = [
  // These pages call /api/slow before they render, and the API doesn't exist while prerendering.
  // Rendering them in the browser only is fine while every scenario clicks after hydration.
  { path: 'scenarios/guard/**', renderMode: RenderMode.Client },
  { path: 'scenarios/resolver/**', renderMode: RenderMode.Client },
  ...angular,
  ...apollo,
  ...ngrx,
  ...ngxs,
  ...rxAngular,
  ...tanstackQuery,
  { path: '**', renderMode: RenderMode.Prerender },
];
