import type { Hono } from 'hono';
import { sleep } from '../../../api/state';

/** Endpoints this group's scenarios call, added to the API (src/api/api.ts). */
export function registerApi(api: Hono): void {
  /** NO12: the pages this user may open, fetched once when the scenario starts. */
  api.get('/api/native/pages', async (c) => {
    await sleep(100);
    return c.json({ pages: ['a', 'b', 'c'] });
  });

  /**
   * NO13: a streamed response. Four NDJSON lines, 75 ms apart (~300 ms in all); the last names
   * the page to open (`?page=`).
   */
  api.get('/api/native/stream', (c) => {
    const page = c.req.query('page') ?? 'a';
    const lines = [{ step: 'queued' }, { step: 'checking' }, { step: 'saving' }, { step: 'done', page }];
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        for (const line of lines) {
          await sleep(75);
          controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        }
        controller.close();
      },
    });
    return new Response(body, {
      headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' },
    });
  });
}
