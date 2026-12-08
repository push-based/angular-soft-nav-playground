import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { VARIANT } from './variant';

// So tools/matrix.mjs can check it runs the build it meant to.
(window as unknown as { __variant: string }).__variant = VARIANT || 'default';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
