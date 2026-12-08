import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ScenarioShell } from '../scenario-shell';
import { supportsWhen } from './native-observable';
import type { Pipeline } from './pipelines';

/**
 * The page-switching native Observable scenarios (NO1–NO8, NO10–NO13, NO15, NO17, NO18). Renders
 * plain buttons with `data-page` and no Angular click binding; once they're in the DOM (browser
 * only), it hands them to the scenario's pipeline from route data, which subscribes with the
 * browser's own Observable and decides when to call navigate(). See each pipeline in pipelines.ts
 * for what runs between the click and navigate().
 */
@Component({
  selector: 'app-native-pages-scenario',
  imports: [ScenarioShell],
  template: `
    <app-scenario-shell [path]="path">
      @for (page of pages; track page) {
        <button
          type="button"
          class="pb-btn pb-btn-ghost"
          [attr.data-testid]="'nav-' + page"
          [attr.data-page]="page"
          (click)="stopPropagation && $event.stopPropagation()"
        >
          {{ armed() === page ? 'Click again to open' : label }} {{ page.toUpperCase() }}
        </button>
      }
    </app-scenario-shell>
    @if (unsupported()) {
      <p class="text-body-sm warning">
        This browser has no Observable or EventTarget.prototype.when(), so the buttons do nothing.
        Use Chrome 135 or later.
      </p>
    }
  `,
  styles: `
    .warning {
      color: var(--color-error-600);
    }
  `,
})
export class NativePagesScenario {
  protected readonly pages = ['a', 'b', 'c'];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly data = this.route.snapshot.data;
  protected readonly path: string = this.data['scenario'];
  protected readonly label: string = this.data['label'] ?? 'Page';
  /** NO17: the buttons stop propagation, as some component libraries' buttons do. */
  protected readonly stopPropagation: boolean = this.data['stopPropagation'] ?? false;
  protected readonly armed = signal<string | null>(null);
  protected readonly unsupported = signal(false);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const injector = inject(Injector);
    const destroyRef = inject(DestroyRef);
    const pipeline: Pipeline = this.data['pipeline'];

    // In the browser only, once the (hydrated) buttons are in the DOM.
    afterNextRender(() => {
      if (!supportsWhen(host)) {
        this.unsupported.set(true);
        return;
      }
      const controller = new AbortController();
      destroyRef.onDestroy(() => controller.abort());
      pipeline({
        host,
        signal: controller.signal,
        navigate: (page) => void this.router.navigate([page], { relativeTo: this.route }),
        armed: this.armed,
        injector,
      });
    });
  }
}
