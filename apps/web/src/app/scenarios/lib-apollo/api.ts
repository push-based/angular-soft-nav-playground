import express, { type Express } from 'express';
import { JOB_MS } from '../polling/job-status';
import type { Job, Order } from './operations';

/** Recent orders and jobs, in memory. Old ones are dropped so the lists stay small. */
const orders: Order[] = [];
const jobs = new Map<string, { readyAt: number }>();
let nextId = 1;

const job = (id: string, readyAt: number): Job => ({
  __typename: 'Job',
  id,
  status: Date.now() >= readyAt ? 'COMPLETE' : 'RUNNING',
});

/**
 * Answers the operations in operations.ts by operationName, with fixed JSON shaped like a GraphQL
 * response (`{ data }` with __typename on every object). Not a GraphQL server: it ignores the
 * query text and selections.
 */
type Resolver = () => { data: unknown; delayMs?: number };

const operations: Record<string, Resolver> = {
  PlaceOrder: () => {
    const order: Order = { __typename: 'Order', id: String(nextId++) };
    orders.unshift(order);
    orders.length = Math.min(orders.length, 5);
    // Like a real write, the answer comes 300 ms later.
    return { data: { placeOrder: order }, delayMs: 300 };
  },
  Orders: () => ({ data: { orders } }),
  StartJob: () => {
    const now = Date.now();
    for (const [id, { readyAt }] of jobs) if (readyAt < now - 60_000) jobs.delete(id);
    const id = String(nextId++);
    const readyAt = now + JOB_MS;
    jobs.set(id, { readyAt });
    return { data: { startJob: job(id, readyAt) } };
  },
  Jobs: () => ({ data: { jobs: [...jobs].map(([id, { readyAt }]) => job(id, readyAt)) } }),
};

/** Endpoints this library's scenarios call, added to the Express server (dev and prod). */
export function registerApi(app: Express): void {
  app.post('/graphql', express.json(), (req, res) => {
    const name: unknown = req.body?.operationName;
    const resolve = typeof name === 'string' ? operations[name] : undefined;
    if (!resolve) {
      res.status(400).json({ errors: [{ message: `Unknown operation ${String(name)}` }] });
      return;
    }
    const { data, delayMs = 0 } = resolve();
    setTimeout(() => res.json({ data }), delayMs);
  });
}
