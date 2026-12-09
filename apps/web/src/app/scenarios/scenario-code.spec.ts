import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SNIPPETS } from 'virtual:scenario-snippets';
import { SCENARIOS } from './scenarios';

describe('scenario snippets', () => {
  it('only name scenarios that exist', () => {
    const paths = new Set(SCENARIOS.map((s) => s.path));
    expect(Object.keys(SNIPPETS).filter((path) => !paths.has(path))).toEqual([]);
  });
});

describe('scenario folders', () => {
  it('point every scenario at a folder that exists, for its GitHub link', () => {
    const missing = SCENARIOS.filter((s) => !s.dir || !existsSync(new URL(`./${s.dir}/`, import.meta.url)));
    expect(missing.map((s) => `${s.path} → ${s.dir}`)).toEqual([]);
  });

  it('put each scenario’s code regions inside its folder or the shared files', () => {
    const outside = SCENARIOS.flatMap((s) =>
      (SNIPPETS[s.path] ?? [])
        .map((snippet) => snippet.file.replace('apps/web/src/app/scenarios/', ''))
        .filter((file) => file.includes('/') && !file.startsWith(`${s.dir}/`))
        .map((file) => `${s.path}: ${file}`),
    );
    expect(outside).toEqual([]);
  });
});
