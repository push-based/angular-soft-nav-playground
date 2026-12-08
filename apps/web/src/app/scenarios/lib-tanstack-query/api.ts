import type { Context, Hono } from 'hono';
import { isRecent, jobId, newId, readList, readyAtOf, sleep, writeList } from '../../../api/state';
import { JOB_MS } from '../polling/job-status';
import type { Job } from './tanstack-api';

const status = (id: string, readyAt: number): Job => ({
  id,
  status: Date.now() >= readyAt ? 'complete' : 'running',
});

/** This browser's recent jobs, newest first. */
const recentJobs = (c: Context) => readList(c, 'tq-jobs').filter(isRecent);

/** Endpoints this library's scenarios call, added to the API (src/api/api.ts). */
export function registerApi(api: Hono): void {
  /** T1, T2: place an order. Answers after 300 ms, like a real write. */
  api.post('/api/tanstack/orders', async (c) => {
    const id = newId();
    writeList(c, 'tq-orders', [id, ...readList(c, 'tq-orders')]);
    await sleep(300);
    return c.json({ id });
  });

  /** T2: the order list the mutation invalidates. */
  api.get('/api/tanstack/orders', (c) => c.json(readList(c, 'tq-orders').map((id) => ({ id }))));

  /** T3, T4: start a job that completes JOB_MS (1.5 s) later. */
  api.post('/api/tanstack/jobs', (c) => {
    const readyAt = Date.now() + JOB_MS;
    const id = jobId(readyAt);
    writeList(c, 'tq-jobs', [id, ...recentJobs(c)]);
    return c.json(status(id, readyAt));
  });

  /** T4: every recent job, like a dashboard's job list. */
  api.get('/api/tanstack/jobs', (c) => c.json(recentJobs(c).map((id) => status(id, readyAtOf(id)!))));

  /** T3: one job's status. */
  api.get('/api/tanstack/jobs/:id', (c) => {
    const id = c.req.param('id');
    const readyAt = readyAtOf(id);
    return readyAt === undefined ? c.json({ error: 'No such job' }, 404) : c.json(status(id, readyAt));
  });
}
