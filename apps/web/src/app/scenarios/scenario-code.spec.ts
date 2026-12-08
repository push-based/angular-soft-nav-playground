import { describe, expect, it } from 'vitest';
import { SNIPPETS } from 'virtual:scenario-snippets';
import { SCENARIOS } from './scenarios';

describe('scenario snippets', () => {
  it('only name scenarios that exist', () => {
    const paths = new Set(SCENARIOS.map((s) => s.path));
    expect(Object.keys(SNIPPETS).filter((path) => !paths.has(path))).toEqual([]);
  });
});
