import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';

/**
 * Small per-browser lists (recent orders, jobs, failed requests) kept in a cookie, not in server
 * memory. The API runs the same in Node (dev, the matrix) and on Cloudflare Workers, where
 * requests can land on different isolates that share no memory. A cookie also keeps visitors of
 * the public demo apart: one visitor's job finishing can't move another visitor's poll.
 */
export function readList(c: Context, name: string): string[] {
  return (getCookie(c, name) ?? '').split('.').filter(Boolean);
}

/** Keeps the first `max` items, newest first. */
export function writeList(c: Context, name: string, items: string[], max = 5): void {
  setCookie(c, name, items.slice(0, max).join('.'), {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    maxAge: 600,
  });
}

/** A short random id, safe inside the cookie lists. */
export const newId = () => Math.random().toString(36).slice(2, 8);

/**
 * Job ids carry the time the job completes (`<readyAt base 36>-<random>`), so a job's status
 * needs no lookup.
 */
export const jobId = (readyAt: number) => `${readyAt.toString(36)}-${newId()}`;

/** When the job completes, or `undefined` for an id that isn't a job id. */
export function readyAtOf(id: string): number | undefined {
  const match = /^([0-9a-z]+)-[0-9a-z]+$/.exec(id);
  const readyAt = match ? parseInt(match[1], 36) : NaN;
  return Number.isFinite(readyAt) ? readyAt : undefined;
}

/** Jobs that completed over a minute ago drop off the lists. */
export const isRecent = (id: string) => (readyAtOf(id) ?? 0) >= Date.now() - 60_000;

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
