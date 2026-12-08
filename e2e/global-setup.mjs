import { startServer } from '../tools/runner.mjs';

/** Starts the production server for VARIANT's build (or uses BASE_URL) for the whole run. */
export default async function setup(project) {
  const server = await startServer({
    variant: process.env.VARIANT ?? '',
    port: process.env.PORT ?? '4317',
    baseUrl: process.env.BASE_URL,
  });
  project.provide('baseUrl', server.base);
  return () => server.stop();
}
