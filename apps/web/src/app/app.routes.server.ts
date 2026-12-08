import { RenderMode, type ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // These pages call /api/slow before they render, and the API doesn't exist while prerendering.
  // Rendering them in the browser only is fine while every scenario clicks after hydration.
  { path: 'scenarios/guard/**', renderMode: RenderMode.Client },
  { path: 'scenarios/resolver/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
