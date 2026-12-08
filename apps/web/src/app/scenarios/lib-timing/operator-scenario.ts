import { HttpClient } from '@angular/common/http';
import { afterNextRender, Component, DestroyRef, ElementRef, inject, Injector } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { ScenarioShell } from '../scenario-shell';
import { PIPELINES } from './operators';

/**
 * O1–O24. The (click) handler only calls next() on a Subject. One RxJS pipeline, chosen by route
 * data (`via`, a key of PIPELINES), runs between that Subject and the subscriber that calls
 * router.navigate(). The pipeline is subscribed once in the browser after the first render, so
 * whatever it starts on subscription (sampleTime's interval, a poll) predates every click.
 */
@Component({
  selector: 'app-operator-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          [attr.data-page]="page"
          (click)="clicks.next(page)"
        >
          Page {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
  `,
})
export class OperatorScenario {
  protected readonly pages = ['a', 'b', 'c'];
  protected readonly clicks = new Subject<string>();
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** From route data: 'rxjs-<via>'. */
  protected readonly path: string = this.route.snapshot.data['scenario'];

  constructor() {
    const pipeline = PIPELINES[this.route.snapshot.data['via'] as string];
    const context = {
      clicks: this.clicks.asObservable(),
      host: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      http: inject(HttpClient),
      injector: inject(Injector),
    };
    const destroyRef = inject(DestroyRef);
    // In the browser only, so intervals and frames never start while prerendering.
    afterNextRender(() => {
      const subscription = pipeline(context).subscribe(
        (page) => void this.router.navigate([page], { relativeTo: this.route }),
      );
      destroyRef.onDestroy(() => subscription.unsubscribe());
    });
  }
}
