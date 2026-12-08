// Readies a build for Cloudflare Workers (wrangler.jsonc), after `npm run build`; VARIANT picks
// the variant build, as for the build itself.
//
// Pages with RenderMode.Client have no prerendered file. The Node server answers them with the
// client-side shell from the server bundle; on Workers, src/worker.ts serves it as a static file,
// so this writes it into the browser build as index.csr.html.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const variant = process.env.VARIANT ?? '';
const dist = fileURLToPath(new URL(`../apps/web/dist${variant && `-${variant}`}/`, import.meta.url));
const { default: shell } = await import(`${dist}server/assets-chunks/index_csr_html.mjs`);
writeFileSync(`${dist}client/index.csr.html`, shell);
console.log(`${dist}client/index.csr.html: the client-side shell for RenderMode.Client pages`);
