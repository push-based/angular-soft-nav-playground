import { Component } from '@angular/core';
import { ScenarioLinks } from '../scenario-links';
import { ScenarioShell } from '../scenario-shell';

/** routerLink to pages with an HTTP resolver. */
@Component({
  selector: 'app-resolver-scenario',
  imports: [ScenarioShell, ScenarioLinks],
  template: `<app-scenario-shell path="resolver"><app-scenario-links /></app-scenario-shell>`,
})
export class ResolverScenario {}
