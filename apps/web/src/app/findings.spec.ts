import { describe, expect, it } from 'vitest';
import { AWAITED, KEEPS, LOSES, TOUR } from './findings';
import { result } from './results/results';
import { SCENARIOS } from './scenarios/scenarios';

/** `5b default: missed`, as the summary has it. */
const recorded = (id: string, build = 'default') => `${id} ${build}: ${result(id, build)?.verdict}`;

describe('the home page’s findings', () => {
  it('only name scenarios that exist', () => {
    const ids = new Set(SCENARIOS.map((s) => s.id));
    const named = [
      ...TOUR.flatMap((step) => step.claims.map((c) => c.id)),
      ...[...KEEPS, ...LOSES].flatMap((item) => item.ids),
      ...AWAITED.map((a) => a.id),
    ];
    expect(named.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('the tour claims the results the matrix recorded', () => {
    const claims = TOUR.flatMap((step) => step.claims);
    expect(claims.map((c) => recorded(c.id, c.build))).toEqual(
      claims.map((c) => `${c.id} ${c.build ?? 'default'}: ${c.verdict}`),
    );
  });

  it('what keeps the click’s context is detected in the default build', () => {
    const ids = KEEPS.flatMap((item) => item.ids);
    expect(ids.map((id) => recorded(id))).toEqual(ids.map((id) => `${id} default: pass`));
  });

  it('what loses the click’s context is missed in the default build', () => {
    const ids = LOSES.flatMap((item) => item.ids);
    expect(ids.map((id) => recorded(id))).toEqual(ids.map((id) => `${id} default: missed`));
  });

  it('awaiting in the click handler is detected in the default build, and as stated under zone.js', () => {
    expect(AWAITED.map((a) => recorded(a.id))).toEqual(AWAITED.map((a) => `${a.id} default: pass`));
    expect(AWAITED.map((a) => recorded(a.id, 'zone'))).toEqual(AWAITED.map((a) => `${a.id} zone: ${a.zone}`));
  });
});
