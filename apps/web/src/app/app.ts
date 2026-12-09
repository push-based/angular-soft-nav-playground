import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { GithubMark, REPO } from './github';
import { BUILDS, CURRENT_BUILD, deploymentOf } from './results/results';
import { ScenarioCode } from './scenarios/scenario-code';
import { ScenarioNav } from './scenarios/scenario-nav';
import { ScenarioPager } from './scenarios/scenario-pager';
import { SoftNavPanel } from './soft-nav/soft-nav-panel';
import { VARIANT } from '../variant';

@Component({
  selector: 'app-root',
  imports: [GithubMark, RouterLink, RouterOutlet, ScenarioCode, ScenarioNav, ScenarioPager, SoftNavPanel],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'navOpen.set(false)' },
  styleUrl: './app.css',
})
export class App {
  /** The scenario list on narrow screens, where it slides over the page. */
  protected readonly navOpen = signal(false);
  protected readonly build = CURRENT_BUILD;
  protected readonly builds = BUILDS;
  protected readonly repo = REPO;
  private readonly document = inject(DOCUMENT);
  protected readonly changeDetection = VARIANT === 'zone' ? 'zone.js' : 'zoneless';

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  /**
   * The open scenario's path, for its code and the previous and next links below the page. A computed of the URL, so it only
   * changes when the scenario does: navigating inside a scenario must not repaint the shell.
   */
  protected readonly scenarioPath = computed(() => /^\/scenarios\/([^/?#(]+)/.exec(this.url())?.[1] ?? null);

  /** Opens the current page in another build's deployment. */
  protected openIn(build: string): void {
    const { pathname, search, hash } = this.document.location;
    this.document.location.assign(deploymentOf(build) + pathname + search + hash);
  }
}
