import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createCssVariablesTheme, createHighlighter, type Highlighter } from 'shiki';
import type { Plugin } from 'vite';

/**
 * The code shown below each scenario, taken from the scenario sources at build time so it can't
 * drift from what the matrix measures. A region names the scenario paths it belongs to:
 *
 *   // #region snippet: polling-background, polling-background-ngrx
 *   …
 *   // #endregion
 *
 * In a component's template, the same markers are HTML comments (`<!-- #region snippet: … -->`,
 * `<!-- #endregion -->`), which Angular drops. A line ending in `// snippet: highlight` (or
 * `<!-- snippet: highlight -->`) is highlighted: the line that decides the result.
 */
export interface Region {
  /** Scenario paths, as in SCENARIOS. */
  paths: string[];
  /** Repository-relative, with forward slashes. */
  file: string;
  /** 1-based lines of the first and last line shown. */
  start: number;
  end: number;
  lang: 'ts' | 'html';
  /** The lines shown, dedented, without the markers. */
  code: string;
  /** 1-based lines within `code` to highlight. */
  highlight: number[];
}

/** What the app imports from `virtual:scenario-snippets`: highlighted regions per scenario path. */
export interface Snippet {
  file: string;
  start: number;
  end: number;
  /** Shiki's HTML; tokens carry `tk-*` classes, colored in src/ui.css. */
  html: string;
}

const OPEN = /^\s*(?:\/\/|<!--)\s*#region snippet:\s*(.+?)\s*(?:-->)?\s*$/;
const CLOSE = /^\s*(?:\/\/|<!--)\s*#endregion\b/;
const HIGHLIGHT = /\s*(?:\/\/\s*snippet: highlight|<!--\s*snippet: highlight\s*-->)\s*$/;

/** The snippet regions in one source file. Throws on unclosed or nested regions. */
export function extractRegions(source: string, file: string): Region[] {
  const regions: Region[] = [];
  const lines = source.split('\n');
  let open: { paths: string[]; lang: Region['lang']; from: number } | null = null;

  lines.forEach((line, i) => {
    const opening = OPEN.exec(line);
    if (opening) {
      if (open) throw new Error(`${file}:${i + 1}: snippet region inside another one (line ${open.from})`);
      const paths = opening[1].split(',').map((p) => p.trim()).filter(Boolean);
      if (!paths.length) throw new Error(`${file}:${i + 1}: snippet region names no scenario`);
      open = { paths, lang: line.trimStart().startsWith('<!--') ? 'html' : 'ts', from: i + 1 };
      return;
    }
    if (!CLOSE.test(line) || !open) return;

    const body = lines.slice(open.from, i);
    const indent = Math.min(...body.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)![0].length));
    const highlight: number[] = [];
    const code = body
      .map((l, n) => {
        if (HIGHLIGHT.test(l)) highlight.push(n + 1);
        return l.replace(HIGHLIGHT, '').slice(Number.isFinite(indent) ? indent : 0);
      })
      .join('\n');
    regions.push({ paths: open.paths, file, start: open.from + 1, end: i, lang: open.lang, code, highlight });
    open = null;
  });

  if (open) throw new Error(`${file}:${(open as { from: number }).from}: snippet region is never closed`);
  return regions;
}

/** Every region under `dir` (recursively), for `.ts` files, in a stable order. */
export function collectRegions(dir: string, root: string): Region[] {
  return (readdirSync(dir, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
    .sort()
    .flatMap((f) => {
      const path = join(dir, f);
      return extractRegions(readFileSync(path, 'utf8'), relative(root, path).split('\\').join('/'));
    });
}

const theme = createCssVariablesTheme({ name: 'css-variables', variablePrefix: '--code-', fontStyle: true });
let highlighter: Promise<Highlighter> | undefined;

/** Highlights the regions and groups them by scenario path. */
export async function snippetsByPath(regions: Region[]): Promise<Record<string, Snippet[]>> {
  highlighter ??= createHighlighter({ themes: [theme], langs: ['angular-ts', 'angular-html'] });
  const h = await highlighter;
  const byPath: Record<string, Snippet[]> = {};
  for (const region of regions) {
    const html = h.codeToHtml(region.code, {
      lang: region.lang === 'html' ? 'angular-html' : 'angular-ts',
      theme: 'css-variables',
      transformers: [
        {
          pre(node) {
            delete node.properties['style'];
          },
          line(node, line) {
            if (region.highlight.includes(line)) this.addClassToHast(node, 'highlight');
          },
          // Classes instead of Shiki's inline styles: a third of the size, and no style attributes.
          span(node) {
            const style = String(node.properties['style'] ?? '');
            delete node.properties['style'];
            const token = /var\(--code-token-([a-z-]+)\)/.exec(style)?.[1];
            if (token) this.addClassToHast(node, `tk-${token}`);
            if (style.includes('font-style:italic')) this.addClassToHast(node, 'tk-italic');
          },
        },
      ],
    });
    for (const path of region.paths) {
      (byPath[path] ??= []).push({ file: region.file, start: region.start, end: region.end, html });
    }
  }
  return byPath;
}

const ID = 'virtual:scenario-snippets';

/**
 * Serves `virtual:scenario-snippets`: `SNIPPETS`, the highlighted regions per scenario path, from
 * every file under `scenariosDir`. In dev, edits to those files reload it.
 */
export function scenarioSnippets(options: { scenariosDir: string; repoRoot: string }): Plugin {
  const resolved = `\0${ID}`;
  return {
    name: 'scenario-snippets',
    resolveId: (id) => (id === ID ? resolved : null),
    async load(id) {
      if (id !== resolved) return null;
      this.addWatchFile(options.scenariosDir);
      const snippets = await snippetsByPath(collectRegions(options.scenariosDir, options.repoRoot));
      // A region shared by several scenarios is one string in the bundle, not one per scenario.
      const html = [...new Set(Object.values(snippets).flatMap((list) => list.map((s) => s.html)))];
      const entries = Object.entries(snippets).map(
        ([path, list]) =>
          `${JSON.stringify(path)}: [${list
            .map(({ html: h, ...rest }) => `{ ...${JSON.stringify(rest)}, html: H[${html.indexOf(h)}] }`)
            .join(', ')}]`,
      );
      return `const H = ${JSON.stringify(html)};\nexport const SNIPPETS = {\n${entries.join(',\n')}\n};`;
    },
    hotUpdate({ file, modules }) {
      if (!file.startsWith(options.scenariosDir) || !file.endsWith('.ts')) return;
      const module = this.environment.moduleGraph.getModuleById(resolved);
      if (!module) return;
      this.environment.moduleGraph.invalidateModule(module);
      return [...modules, module];
    },
  };
}
