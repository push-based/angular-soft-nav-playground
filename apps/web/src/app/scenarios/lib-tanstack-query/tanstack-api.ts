import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface Order {
  id: string;
}

export interface Job {
  id: string;
  status: 'running' | 'complete';
}

/**
 * The HTTP calls behind the TanStack Query scenarios, as an Observable-returning service the query
 * and mutation functions wrap with lastValueFrom(), like the Angular examples' TasksAPI.
 */
@Injectable({ providedIn: 'root' })
export class TanstackApi {
  private readonly http = inject(HttpClient);

  placeOrder = () => this.http.post<Order>('/api/tanstack/orders', {});
  getOrders = () => this.http.get<Order[]>('/api/tanstack/orders');
  startJob = () => this.http.post<Job>('/api/tanstack/jobs', {});
  getJobs = () => this.http.get<Job[]>('/api/tanstack/jobs');
  getJob = (id: string) => this.http.get<Job>(`/api/tanstack/jobs/${id}`);
}
