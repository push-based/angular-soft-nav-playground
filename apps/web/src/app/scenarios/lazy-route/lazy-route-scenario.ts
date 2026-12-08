import { Component } from '@angular/core';
import { ScenarioLinks } from '../scenario-links';
import { ScenarioShell } from '../scenario-shell';

/** routerLink to loadComponent routes, one chunk per page. */
@Component({
  selector: 'app-lazy-route-scenario',
  imports: [ScenarioShell, ScenarioLinks],
  template: `<app-scenario-shell path="lazy-route"><app-scenario-links /></app-scenario-shell>`,
})
export class LazyRouteScenario {}
