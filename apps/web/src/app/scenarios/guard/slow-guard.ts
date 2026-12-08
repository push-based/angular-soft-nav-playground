import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { map } from 'rxjs';

/** Lets every navigation through, after a 300 ms request to /api/slow, like an auth check. */
export const slowGuard: CanActivateFn = () =>
  inject(HttpClient)
    .get('/api/slow?ms=300')
    .pipe(map(() => true));
