import { describe, expect, it } from 'vitest';
import { extractRegions, snippetsByPath } from './scenario-snippets';

const source = [
  'export class Demo {',
  '  // #region snippet: one, two',
  '  go(page: string): void {',
  '    void this.router.navigate([page]); // snippet: highlight',
  '  }',
  '  // #endregion',
  '}',
].join('\n');

describe('extractRegions', () => {
  it('reads the paths, the lines shown and the highlighted line', () => {
    expect(extractRegions(source, 'demo.ts')).toEqual([
      {
        paths: ['one', 'two'],
        file: 'demo.ts',
        start: 3,
        end: 5,
        lang: 'ts',
        code: 'go(page: string): void {\n  void this.router.navigate([page]);\n}',
        highlight: [2],
      },
    ]);
  });

  it('reads HTML markers in a template as an HTML region', () => {
    const template = ['  template: `', '    <!-- #region snippet: links -->', '    <a routerLink="b">B</a>', '    <!-- #endregion -->', '  `,'];
    const [region] = extractRegions(template.join('\n'), 'links.ts');
    expect(region).toMatchObject({ paths: ['links'], lang: 'html', start: 3, end: 3, code: '<a routerLink="b">B</a>' });
  });

  it('rejects nested and unclosed regions', () => {
    expect(() => extractRegions('// #region snippet: a\n// #region snippet: b\n// #endregion', 'x.ts')).toThrow(/inside another/);
    expect(() => extractRegions('// #region snippet: a\nfoo();', 'x.ts')).toThrow(/never closed/);
  });
});

describe('snippetsByPath', () => {
  it('highlights each region once and files it under every path it names', async () => {
    const snippets = await snippetsByPath(extractRegions(source, 'demo.ts'));
    expect(Object.keys(snippets)).toEqual(['one', 'two']);
    expect(snippets['one'][0]).toMatchObject({ file: 'demo.ts', start: 3, end: 5 });
    expect(snippets['one'][0].html).toContain('class="line highlight"');
    expect(snippets['one'][0].html).not.toContain('snippet: highlight');
    expect(snippets['one'][0].html).toContain('class="tk-function"');
    expect(snippets['one'][0].html).not.toContain('style=');
  });
});
