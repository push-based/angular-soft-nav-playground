import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import type { CanMatchFn } from '@angular/router';
import { map } from 'rxjs';

/** Lets the lazy routes match after a 300 ms request to /api/slow, like a feature-flag check. */
export const slowCanMatch: CanMatchFn = () =>
  inject(HttpClient)
    .get('/api/slow', { params: { ms: 300 } })
    .pipe(map(() => true));
