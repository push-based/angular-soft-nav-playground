import type { EnvironmentProviders, Provider } from '@angular/core';

/** Root providers this library's scenarios need. Prefer route-level providers where they work. */
export const providers: (Provider | EnvironmentProviders)[] = [];
