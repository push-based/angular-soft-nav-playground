/** What /api/status answers. */
export interface JobStatus {
  done: boolean;
}

/** How long the fake job takes after the click, in milliseconds. */
export const JOB_MS = 1500;

export const statusUrl = (readyAt: number) => `/api/status?readyAt=${readyAt}`;
