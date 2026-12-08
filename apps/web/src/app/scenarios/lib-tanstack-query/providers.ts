import type { EnvironmentProviders, Provider } from '@angular/core';

/**
 * Root providers this library's scenarios need. None: each TanStack Query scenario route provides
 * its own QueryClient with provideTanStackQuery() in its route-level providers (see routes.ts).
 */
export const providers: (Provider | EnvironmentProviders)[] = [];
