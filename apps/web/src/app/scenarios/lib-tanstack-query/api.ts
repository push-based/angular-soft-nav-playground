import type { Express } from 'express';
import { JOB_MS } from '../polling/job-status';
import type { Job, Order } from './tanstack-api';

/** Recent orders and jobs, in memory. Old ones are dropped so the lists stay small. */
const orders: Order[] = [];
const jobs = new Map<string, { readyAt: number }>();
let nextId = 1;

const jobStatus = (id: string, readyAt: number): Job => ({
  id,
  status: Date.now() >= readyAt ? 'complete' : 'running',
});

/** Endpoints this library's scenarios call, added to the Express server (dev and prod). */
export function registerApi(app: Express): void {
  /** T1, T2: place an order. Answers after 300 ms, like a real write. */
  app.post('/api/tanstack/orders', (_req, res) => {
    const order: Order = { id: String(nextId++) };
    orders.unshift(order);
    orders.length = Math.min(orders.length, 5);
    setTimeout(() => res.json(order), 300);
  });

  /** T2: the order list the mutation invalidates. */
  app.get('/api/tanstack/orders', (_req, res) => {
    res.json(orders);
  });

  /** T3, T4: start a job that completes JOB_MS (1.5 s) later. */
  app.post('/api/tanstack/jobs', (_req, res) => {
    const now = Date.now();
    for (const [id, job] of jobs) if (job.readyAt < now - 60_000) jobs.delete(id);
    const id = String(nextId++);
    const readyAt = now + JOB_MS;
    jobs.set(id, { readyAt });
    res.json(jobStatus(id, readyAt));
  });

  /** T4: every recent job, like a dashboard's job list. */
  app.get('/api/tanstack/jobs', (_req, res) => {
    res.json([...jobs].map(([id, { readyAt }]) => jobStatus(id, readyAt)));
  });

  /** T3: one job's status. */
  app.get('/api/tanstack/jobs/:id', (req, res) => {
    const job = jobs.get(req.params.id);
    if (!job) res.status(404).json({ error: 'No such job' });
    else res.json(jobStatus(req.params.id, job.readyAt));
  });
}
