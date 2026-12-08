import { Component } from '@angular/core';
import { ScenarioPage } from '../scenario-page';

/** Page C of the lazy-route scenario, in a chunk of its own. */
@Component({
  selector: 'app-lazy-page-c',
  imports: [ScenarioPage],
  template: '<app-scenario-page />',
})
export default class LazyPageC {}
