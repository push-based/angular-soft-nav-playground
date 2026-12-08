import { Component } from '@angular/core';
import { ScenarioLinks } from '../scenario-links';
import { ScenarioShell } from '../scenario-shell';

/** routerLink to pages behind an async canActivate guard. */
@Component({
  selector: 'app-guard-scenario',
  imports: [ScenarioShell, ScenarioLinks],
  template: `<app-scenario-shell path="guard"><app-scenario-links /></app-scenario-shell>`,
})
export class GuardScenario {}
