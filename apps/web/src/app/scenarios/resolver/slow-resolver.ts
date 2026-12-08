import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';

/** Resolves the page's data from a 300 ms request to /api/slow. */
export const slowResolver: ResolveFn<{ servedAt: string }> = () =>
  inject(HttpClient).get<{ servedAt: string }>('/api/slow?ms=300');
