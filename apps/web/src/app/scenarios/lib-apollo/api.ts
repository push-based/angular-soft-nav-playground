import type { Context, Hono } from 'hono';
import { isRecent, jobId, newId, readList, readyAtOf, sleep, writeList } from '../../../api/state';
import { JOB_MS } from '../polling/job-status';
import type { Job, Order } from './operations';

const job = (id: string, readyAt: number): Job => ({
  __typename: 'Job',
  id,
  status: Date.now() >= readyAt ? 'COMPLETE' : 'RUNNING',
});

const order = (id: string): Order => ({ __typename: 'Order', id });

/** This browser's recent jobs, newest first. */
const recentJobs = (c: Context) => readList(c, 'gql-jobs').filter(isRecent);

/**
 * Answers the operations in operations.ts by operationName, with fixed JSON shaped like a GraphQL
 * response (`{ data }` with __typename on every object). Not a GraphQL server: it ignores the
 * query text and selections.
 */
type Resolver = (c: Context) => { data: unknown; delayMs?: number };

const operations: Record<string, Resolver> = {
  PlaceOrder: (c) => {
    const id = newId();
    writeList(c, 'gql-orders', [id, ...readList(c, 'gql-orders')]);
    // Like a real write, the answer comes 300 ms later.
    return { data: { placeOrder: order(id) }, delayMs: 300 };
  },
  Orders: (c) => ({ data: { orders: readList(c, 'gql-orders').map(order) } }),
  StartJob: (c) => {
    const readyAt = Date.now() + JOB_MS;
    const id = jobId(readyAt);
    writeList(c, 'gql-jobs', [id, ...recentJobs(c)]);
    return { data: { startJob: job(id, readyAt) } };
  },
  Jobs: (c) => ({ data: { jobs: recentJobs(c).map((id) => job(id, readyAtOf(id)!)) } }),
};

/** Endpoints this library's scenarios call, added to the API (src/api/api.ts). */
export function registerApi(api: Hono): void {
  api.post('/graphql', async (c) => {
    const body = await c.req.json<{ operationName?: unknown }>().catch(() => null);
    const name = body?.operationName;
    const resolve = typeof name === 'string' ? operations[name] : undefined;
    if (!resolve) {
      return c.json({ errors: [{ message: `Unknown operation ${String(name)}` }] }, 400);
    }
    const { data, delayMs = 0 } = resolve(c);
    await sleep(delayMs);
    return c.json({ data });
  });
}
