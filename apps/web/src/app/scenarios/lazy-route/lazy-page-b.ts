import { Component } from '@angular/core';
import { ScenarioPage } from '../scenario-page';

/** Page B of the lazy-route scenario, in a chunk of its own. */
@Component({
  selector: 'app-lazy-page-b',
  imports: [ScenarioPage],
  template: '<app-scenario-page />',
})
export default class LazyPageB {}
