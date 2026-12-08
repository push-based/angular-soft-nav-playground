import type { Hono } from 'hono';
import { readList, writeList } from '../../../api/state';

/** Endpoints this library's scenarios call, added to the API (src/api/api.ts). */
export function registerApi(api: Hono): void {
  /**
   * O23. Fails the first request for each `?id=` with 503 and answers the next one with 200, so
   * a client that retries once succeeds. Remembers the browser's last 20 failed ids.
   */
  api.get('/api/timing/flaky', (c) => {
    const id = (c.req.query('id') ?? '').replace(/[^0-9a-z-]/gi, '');
    const failed = readList(c, 'flaky');
    if (failed.includes(id)) {
      writeList(c, 'flaky', failed.filter((f) => f !== id), 20);
      return c.json({ ok: true, attempt: 2 });
    }
    writeList(c, 'flaky', [id, ...failed], 20);
    return c.json({ ok: false, attempt: 1 }, 503);
  });
}
