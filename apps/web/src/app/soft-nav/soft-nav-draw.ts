import { VERDICTS } from '../results/results';
import { countRows, ms, type ChainStep, type Row, type RowVerdict } from './soft-nav-rows';

/** Label and icon per verdict: the matrix's, plus `quiet` for a URL change with nothing to paint. */
const SHOWN: Record<RowVerdict, { label: string; icon: string }> = {
  pass: VERDICTS.pass,
  missed: VERDICTS.missed,
  wrong: VERDICTS.wrong,
  quiet: { label: 'No paint', icon: '–' },
};

/** One glyph per kind of step, so the chain reads without color. */
const GLYPH: Record<ChainStep['kind'], string> = { interaction: '●', url: '◆', content: '■', paint: '▲' };

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

const mark = (verdict: RowVerdict) =>
  el('span', { class: 'ui-mark ui-mark--round', 'aria-hidden': 'true' }, SHOWN[verdict].icon);

function fill(item: HTMLLIElement, row: Row): void {
  // The scenario's own part of the URL is dimmed, so what changed stands out.
  const base = /^\/scenarios\/[^/?#(]+/.exec(row.url)?.[0] ?? '';
  item.dataset['verdict'] = row.verdict;
  item.replaceChildren(
    el(
      'div',
      { class: 'entry-head' },
      el('span', { class: 'ui-verdict' }, mark(row.verdict), SHOWN[row.verdict].label),
      el('code', { class: 'url' }, el('span', { class: 'base' }, base), row.url.slice(base.length) || '/'),
    ),
    el(
      'ol',
      { class: 'chain' },
      ...row.steps.map((s, i) =>
        el(
          'li',
          { 'data-kind': s.kind, ...(s.flagged ? { 'data-flagged': '' } : {}) },
          el('span', { class: 'glyph', 'aria-hidden': 'true' }, GLYPH[s.kind]),
          el('span', { class: 'what' }, s.label, ...(s.tag ? [el('small', {}, s.tag)] : [])),
          el('span', { class: 'at' }, i === 0 ? ms(0) : `+${ms(s.at)}`),
        ),
      ),
    ),
    el('p', { class: 'why' }, row.why),
  );
}

/**
 * Returns the function that draws the rows into the panel at `host`, newest first, with plain DOM
 * calls: it runs from SoftNavLog's timer, outside Angular. Rows are keyed, so one that hasn't
 * changed isn't touched.
 */
export function createDrawer(host: HTMLElement): (rows: Row[]) => void {
  const items = new Map<string, { shown: string; item: HTMLLIElement }>();
  let tallied = '';

  return (rows) => {
    const list = host.querySelector<HTMLElement>('.entries');
    if (!list) return;

    const wanted = [...rows].reverse();
    const keys = new Set(wanted.map((r) => r.key));
    for (const [key, { item }] of items) {
      if (keys.has(key)) continue;
      item.remove();
      items.delete(key);
    }
    wanted.forEach((row, i) => {
      let entry = items.get(row.key);
      if (!entry) items.set(row.key, (entry = { shown: '', item: el('li', { class: 'entry' }) }));
      const shown = JSON.stringify(row);
      if (entry.shown !== shown) fill(entry.item, row);
      entry.shown = shown;
      if (list.children[i] !== entry.item) list.insertBefore(entry.item, list.children[i] ?? null);
    });

    const counts = countRows(rows);
    const tally = JSON.stringify(counts);
    if (tally === tallied) return;
    tallied = tally;
    const verdicts = (Object.keys(counts) as RowVerdict[]).filter((v) => counts[v] > 0);
    host.querySelector('.tally')?.replaceChildren(
      ...verdicts.map((v) =>
        el('span', { 'data-verdict': v, title: `${counts[v]} ${SHOWN[v].label.toLowerCase()}` }, mark(v), String(counts[v])),
      ),
    );
    host.querySelector('.tally')?.setAttribute('aria-label', verdicts.map((v) => `${counts[v]} ${SHOWN[v].label.toLowerCase()}`).join(', '));
    host.toggleAttribute('data-empty', rows.length === 0);
  };
}
