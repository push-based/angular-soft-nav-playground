import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map, type Observable, of, switchMap } from 'rxjs';
import { PageCard } from '../page-card';

interface Slow {
  servedAt: string;
}

let instances = 0;

/**
 * A detail page on a `:id` route. Moving from /a to /b only changes the param, so the router keeps
 * this instance and paramMap emits the new id. Synchronously the page renders the id straight
 * away; with `http` in the route's data it renders after paramMap.pipe(switchMap(http)) answers
 * (/api/slow, 300 ms), the previous page staying on screen meanwhile.
 */
@Component({
  selector: 'app-param-page',
  imports: [PageCard],
  template: `
    @if (detail(); as d) {
      <app-page-card [page]="d.id" [note]="d.note" />
    }
  `,
})
export class ParamPage {
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly instance = ++instances;

  protected readonly detail = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('id') ?? 'a'),
      switchMap((id) => this.load(id)),
    ),
  );

  private load(id: string): Observable<{ id: string; note: string }> {
    const reused = `Component instance #${this.instance}, reused while only :id changes.`;
    if (!this.route.snapshot.data['http']) return of({ id, note: reused });
    return this.http
      .get<Slow>('/api/slow', { params: { ms: 300, id } })
      .pipe(map((r) => ({ id, note: `${reused} Loaded from /api/slow at ${r.servedAt}.` })));
  }
}
