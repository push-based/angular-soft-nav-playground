import type { Verdict } from './results/results';

/**
 * What the playground found, for the home page: a tour through the scenarios that tell the story,
 * and the rule behind them. Every result named here is checked against results/summary.json by
 * findings.spec.ts, so the text can't drift from the matrix.
 */

/** A scenario a finding points at, and the result the text says it has. */
export interface Claim {
  /** Scenario id, e.g. '5b'. */
  id: string;
  /** The build the result is from. Defaults to the default build. */
  build?: string;
  verdict: Verdict;
}

export interface TourStep {
  title: string;
  /** What to do, and what the soft navigations panel shows. */
  body: string;
  claims: Claim[];
}

export const TOUR: TourStep[] = [
  {
    title: 'Start with the baseline',
    body: 'Click between the pages. Each click adds a Detected row to the panel: the click, the URL change a few milliseconds later, then the paint.',
    claims: [{ id: '0', verdict: 'pass' }],
  },
  {
    title: 'Let the click start a poll',
    body: 'The click starts a timer that polls a job for 1.5 s, then navigates. The timer descends from the click, so Chrome still links the navigation to it.',
    claims: [{ id: '5a', verdict: 'pass' }],
  },
  {
    title: 'Use a poll that was already running',
    body: 'Same button, same wait. But this poll started with the app, and the click only tells it where to go. Every navigation is Missed.',
    claims: [{ id: '5b', verdict: 'missed' }],
  },
  {
    title: 'Fix it with an await',
    body: 'P24 sets a flag for the running poll: missed. P25 awaits a promise the same poll resolves. The code after the await keeps the click’s context, and Chrome reports it.',
    claims: [
      { id: 'P24', verdict: 'missed' },
      { id: 'P25', verdict: 'pass' },
    ],
  },
  {
    title: 'Watch zone.js undo the fix',
    body: 'Open P25 in the zone build. zone.js runs promise reactions from its own queue, so the code after the await gets the poll’s context, and the navigation is missed again.',
    claims: [{ id: 'P25', build: 'zone', verdict: 'missed' }],
  },
  {
    title: 'Detected isn’t always right',
    body: 'Type in the debounced search. Chrome reports the navigation, but counts the paint of a typed letter, about 450 ms before the URL changes. Navigating on every keystroke is reported correctly.',
    claims: [
      { id: '6a', verdict: 'wrong' },
      { id: '6b', verdict: 'pass' },
    ],
  },
];

/** One kind of async work, and the scenarios that show what Chrome does with it. */
export interface RuleItem {
  label: string;
  ids: string[];
}

/** Async work that carries the click's context to `navigate()`: detected in the default build. */
export const KEEPS: RuleItem[] = [
  { label: 'Microtasks, promises and await', ids: ['P2', 'P3', 'P4'] },
  { label: 'Timers the click starts', ids: ['P6', 'P7', 'P8'] },
  { label: 'requestAnimationFrame and requestIdleCallback', ids: ['P9', 'P11'] },
  { label: 'scheduler.postTask() and scheduler.yield()', ids: ['P14', 'P15', 'P16'] },
  { label: 'MessageChannel and window.postMessage()', ids: ['P12', 'P13'] },
  { label: 'fetch() and XMLHttpRequest', ids: ['P17', 'P18'] },
  { label: 'MutationObserver', ids: ['P5'] },
  { label: 'A view transition’s update callback', ids: ['P23'] },
  { label: 'A lazy route’s import()', ids: ['1'] },
];

/** Callbacks fired by a source the click didn't schedule: missed in the default build. */
export const LOSES: RuleItem[] = [
  { label: 'A timer or interval that was already running', ids: ['5b', 'P24', 'P26'] },
  { label: 'A Web Worker’s reply', ids: ['P19'] },
  { label: 'An IndexedDB success event', ids: ['P20'] },
  { label: 'A Web Locks callback', ids: ['P22'] },
  { label: 'BroadcastChannel', ids: ['P13b'] },
  { label: 'RxJS operators whose timer runs from subscription', ids: ['O8', 'O9', 'O18'] },
];

/**
 * The way out: the same sources, awaited as a promise in the click handler. Detected in the
 * default build; under zone.js only the Web Locks one (`zone: 'pass'`) still is.
 */
export const AWAITED: { id: string; zone: Verdict }[] = [
  { id: 'P25', zone: 'missed' },
  { id: 'P19b', zone: 'missed' },
  { id: 'P20b', zone: 'missed' },
  { id: 'P22b', zone: 'pass' },
  { id: 'O21', zone: 'missed' },
];
