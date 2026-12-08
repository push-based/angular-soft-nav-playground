import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { PageCard } from './page-card';

/** A page a scenario navigates to, rendered straight away by the router. */
@Component({
  selector: 'app-scenario-page',
  imports: [PageCard],
  template: `<app-page-card [page]="name()" [note]="note()" />`,
})
export class ScenarioPage {
  private readonly data = toSignal(inject(ActivatedRoute).data, { requireSync: true });
  protected readonly name = computed(() => this.data()['page'] as string);
  protected readonly note = computed(() => {
    const resolved = this.data()['resolved'] as { servedAt: string } | undefined;
    return resolved && `Resolved from /api/slow at ${resolved.servedAt}.`;
  });
}
