import type { Express } from 'express';

/** Endpoints this library's scenarios call, added to the Express server (dev and prod). */
export function registerApi(app: Express): void {
  /**
   * O23. Fails the first request for each `?id=` with 503 and answers the next one with 200, so
   * a client that retries once succeeds. Remembers the last 1000 ids.
   */
  const failed = new Set<string>();
  app.get('/api/timing/flaky', (req, res) => {
    const id = String(req.query['id'] ?? '');
    if (failed.has(id)) {
      failed.delete(id);
      res.json({ ok: true, attempt: 2 });
      return;
    }
    failed.add(id);
    if (failed.size > 1000) failed.delete(failed.values().next().value!);
    res.status(503).json({ ok: false, attempt: 1 });
  });
}
