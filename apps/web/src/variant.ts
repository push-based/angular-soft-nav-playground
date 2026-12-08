import {
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import {
  withExperimentalPlatformNavigation,
  withRouterConfig,
  withViewTransitions,
  type RouterFeatures,
} from '@angular/router';

declare const __VARIANT__: string;

/**
 * The build variant, set by VARIANT at build time (see vite.config.ts). The default build is
 * zoneless with the router's defaults.
 *
 * - `zone`: zone.js with `provideZoneChangeDetection({ eventCoalescing: true })`, what ng new
 *   generated before zoneless became the default. The build also rewrites async/await for zone.js.
 * - `view-transitions`: `withViewTransitions()`. Every navigation's DOM update runs inside
 *   document.startViewTransition().
 * - `platform-navigation`: `withExperimentalPlatformNavigation()`. The router navigates through
 *   the Navigation API (navigation.navigate()) instead of history.pushState().
 * - `eager-url`: `urlUpdateStrategy: 'eager'`. The URL changes when navigation starts, before
 *   guards, resolvers and lazy loading, instead of after them.
 */
export const VARIANT: string = typeof __VARIANT__ === 'string' ? __VARIANT__ : '';

export const changeDetectionProviders: (Provider | EnvironmentProviders)[] =
  VARIANT === 'zone'
    ? [provideZoneChangeDetection({ eventCoalescing: true })]
    : [provideZonelessChangeDetection()];

export const routerFeatures: RouterFeatures[] =
  VARIANT === 'view-transitions'
    ? [withViewTransitions()]
    : // Browser only: the server has no Navigation API, and the feature fails to inject there.
      VARIANT === 'platform-navigation' && typeof navigation !== 'undefined'
      ? [withExperimentalPlatformNavigation()]
      : VARIANT === 'eager-url'
        ? [withRouterConfig({ urlUpdateStrategy: 'eager' })]
        : [];
