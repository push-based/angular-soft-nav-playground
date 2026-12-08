import { Component, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CURRENT_BUILD } from './results/results';
import { ScenarioNav } from './scenarios/scenario-nav';
import { SoftNavPanel } from './soft-nav/soft-nav-panel';
import { VARIANT } from '../variant';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, ScenarioNav, SoftNavPanel],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'navOpen.set(false)' },
  styleUrl: './app.css',
})
export class App {
  /** The scenario list on narrow screens, where it slides over the page. */
  protected readonly navOpen = signal(false);
  protected readonly build = CURRENT_BUILD;
  protected readonly changeDetection = VARIANT === 'zone' ? 'zone.js' : 'zoneless';
}
