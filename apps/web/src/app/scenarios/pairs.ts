import { SCENARIOS, type Scenario } from './scenarios';

/**
 * Scenarios worth opening side by side: the same pattern, written the way Chrome detects and the
 * way it doesn't. Each pair is [detected, not detected] by scenario id, as measured in the default
 * build; pairs.spec.ts checks that against results/summary.json.
 */
export const PAIRS: [detected: string, notDetected: string][] = [
  // A poll the click starts, and one that was already running.
  ['5a', '5b'],
  ['5c', '5d'],
  ['T3', 'T4a'],
  ['G3', 'G4'],
  ['NO10', 'NO11'],
  ['R3', 'R4'],
  // The running poll again, with the mutation invalidating its query.
  ['T4b', 'T4a'],
  // Navigating on every keystroke, and after a debounce.
  ['6b', '6a'],
  ['F4', 'F3'],
  // The same foreign source, awaited as a promise in the click handler and used as a callback.
  ['P25', 'P24'],
  ['P19b', 'P19'],
  ['P20b', 'P20'],
  ['P22b', 'P22'],
  ['O21', 'O22'],
  ['NO8', 'NO6'],
  // A message the click posts to its own channel, and one that goes through the browser.
  ['P12', 'P13b'],
  // An operator whose timer the click starts, and one whose timer runs from subscription.
  ['O7', 'O8'],
  ['O2', 'O9'],
  // An existing timer that is only read, and one that emits.
  ['O17', 'O18'],
];

const BY_ID = new Map(SCENARIOS.map((s) => [s.id, s]));

/** The scenarios to compare `id` with, in the order of PAIRS. */
export function counterparts(id: string): Scenario[] {
  return PAIRS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
    .map((other) => BY_ID.get(other))
    .filter((s): s is Scenario => s !== undefined);
}

/** The scenarios before and after `path` in the sidebar's order. */
export function neighbours(path: string): { previous?: Scenario; next?: Scenario } {
  const i = SCENARIOS.findIndex((s) => s.path === path);
  return i === -1 ? {} : { previous: SCENARIOS[i - 1], next: SCENARIOS[i + 1] };
}
