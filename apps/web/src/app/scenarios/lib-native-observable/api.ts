import type { Express } from 'express';

/** Endpoints this group's scenarios call, added to the Express server (dev and prod). */
export function registerApi(app: Express): void {
  /** NO12: the pages this user may open, fetched once when the scenario starts. */
  app.get('/api/native/pages', (_req, res) => {
    setTimeout(() => res.json({ pages: ['a', 'b', 'c'] }), 100);
  });

  /**
   * NO13: a streamed response. Four NDJSON lines, 75 ms apart (~300 ms in all); the last names
   * the page to open (`?page=`).
   */
  app.get('/api/native/stream', (req, res) => {
    const page = String(req.query['page'] ?? 'a');
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Cache-Control', 'no-store');
    res.flushHeaders();
    const lines = [
      { step: 'queued' },
      { step: 'checking' },
      { step: 'saving' },
      { step: 'done', page },
    ];
    lines.forEach((line, i) =>
      setTimeout(() => {
        res.write(`${JSON.stringify(line)}\n`);
        if (i === lines.length - 1) res.end();
      }, 75 * (i + 1)),
    );
  });
}
