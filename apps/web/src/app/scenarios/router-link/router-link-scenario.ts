import { Component } from '@angular/core';
import { ScenarioLinks } from '../scenario-links';
import { ScenarioShell } from '../scenario-shell';

/**
 * Baseline: a plain routerLink click. The pages are eager components, not lazy routes, so lazy
 * loading can't affect the result.
 */
@Component({
  selector: 'app-router-link-scenario',
  imports: [ScenarioShell, ScenarioLinks],
  template: `<app-scenario-shell path="router-link"><app-scenario-links /></app-scenario-shell>`,
})
export class RouterLinkScenario {}
