import { describe, expect, it } from 'vitest';
import { result } from '../results/results';
import { counterparts, neighbours, PAIRS } from './pairs';
import { SCENARIOS } from './scenarios';

describe('scenario pairs', () => {
  it('only name scenarios that exist, each pair once', () => {
    const ids = new Set(SCENARIOS.map((s) => s.id));
    expect(PAIRS.flat().filter((id) => !ids.has(id))).toEqual([]);
    const keys = PAIRS.map((pair) => [...pair].sort().join('+'));
    expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([]);
  });

  it('pair a scenario Chrome detects with one it doesn’t, in the default build', () => {
    const verdict = (id: string) => result(id, 'default')?.verdict;
    expect(PAIRS.filter(([detected]) => verdict(detected) !== 'pass')).toEqual([]);
    expect(PAIRS.filter(([, notDetected]) => verdict(notDetected) === 'pass')).toEqual([]);
  });

  it('link both ways', () => {
    expect(counterparts('5b').map((s) => s.id)).toEqual(['5a']);
    expect(counterparts('5a').map((s) => s.id)).toEqual(['5b']);
    expect(counterparts('T4a').map((s) => s.id)).toEqual(['T3', 'T4b']);
    expect(counterparts('0')).toEqual([]);
  });
});

describe('neighbours', () => {
  it('follow the sidebar’s order and stop at its ends', () => {
    const [first, second] = SCENARIOS;
    expect(neighbours(first.path)).toEqual({ previous: undefined, next: second });
    expect(neighbours(SCENARIOS.at(-1)!.path).next).toBeUndefined();
    expect(neighbours(second.path).previous).toBe(first);
    expect(neighbours('no-such-scenario')).toEqual({});
  });
});
