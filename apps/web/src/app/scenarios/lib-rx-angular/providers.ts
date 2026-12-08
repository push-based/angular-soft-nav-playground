import type { EnvironmentProviders, Provider } from '@angular/core';

/**
 * Root providers this library's scenarios need. None: rxState(), rxActions() and rxEffects() are
 * created in the components and need no providers. RxState keeps its default queueScheduler (no
 * provideRxStateConfig), so state updates run synchronously in the task that caused them.
 */
export const providers: (Provider | EnvironmentProviders)[] = [];
