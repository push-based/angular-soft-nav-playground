import type { HttpClient } from '@angular/common/http';
import { type Injector, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  animationFrameScheduler,
  asapScheduler,
  asyncScheduler,
  auditTime,
  BehaviorSubject,
  bufferTime,
  combineLatest,
  concatMap,
  debounceTime,
  defer,
  delay,
  exhaustMap,
  filter,
  firstValueFrom,
  fromEvent,
  ignoreElements,
  interval,
  map,
  merge,
  mergeMap,
  type Observable,
  observeOn,
  retry,
  sampleTime,
  share,
  Subject,
  switchMap,
  take,
  tap,
  throttleTime,
  timer,
  withLatestFrom,
  zip,
} from 'rxjs';

export interface PipelineContext {
  /** The page of every (click), from a Subject the click handler calls next() on. */
  clicks: Observable<string>;
  /** The scenario's host element, for fromEvent(). */
  host: HTMLElement;
  http: HttpClient;
  injector: Injector;
}

/**
 * A stream of pages to navigate to, built from the clicks. It is subscribed once in the browser
 * when the scenario renders, so anything it starts on subscription (an interval, a buffer)
 * predates every click. The scenario calls router.navigate() for each page it emits.
 */
export type Pipeline = (context: PipelineContext) => Observable<string>;

/** The poll that predates the click in O21, O22 and O24. */
const POLL_MS = 500;

const slow = (http: HttpClient, page: string) =>
  http.get('/api/slow', { params: { ms: 300 } }).pipe(map(() => page));

/** Runs `poll` for as long as the pipeline is subscribed, without emitting its values. */
const alongside = <T>(poll: Observable<unknown>, pages: Observable<T>) =>
  merge(poll.pipe(ignoreElements()), pages);

export const PIPELINES: Record<string, Pipeline> = {
  subject: ({ clicks }) => clicks,

  delay: ({ clicks }) => clicks.pipe(delay(300)),

  /** The page comes from a native listener on the host, not from Angular's (click). */
  'from-event': ({ host }) =>
    fromEvent<MouseEvent>(host, 'click').pipe(
      map((event) => (event.target as Element).closest<HTMLElement>('[data-page]')?.dataset['page']),
      filter((page): page is string => page !== undefined),
      delay(300),
    ),

  'debounce-time': ({ clicks }) => clicks.pipe(debounceTime(300)),

  'throttle-time': ({ clicks }) => clicks.pipe(throttleTime(300)),

  'throttle-time-trailing': ({ clicks }) =>
    clicks.pipe(throttleTime(300, undefined, { leading: false, trailing: true })),

  'audit-time': ({ clicks }) => clicks.pipe(auditTime(300)),

  'sample-time': ({ clicks }) => clicks.pipe(sampleTime(300)),

  'buffer-time': ({ clicks }) =>
    clicks.pipe(
      bufferTime(300),
      filter((pages) => pages.length > 0),
      map((pages) => pages.at(-1)!),
    ),

  'observe-on-async': ({ clicks }) => clicks.pipe(observeOn(asyncScheduler)),

  'observe-on-asap': ({ clicks }) => clicks.pipe(observeOn(asapScheduler)),

  'observe-on-animation-frame': ({ clicks }) => clicks.pipe(observeOn(animationFrameScheduler)),

  'switch-map-http': ({ clicks, http }) => clicks.pipe(switchMap((page) => slow(http, page))),

  'exhaust-map-http': ({ clicks, http }) => clicks.pipe(exhaustMap((page) => slow(http, page))),

  'concat-map-http': ({ clicks, http }) => clicks.pipe(concatMap((page) => slow(http, page))),

  'merge-map-http': ({ clicks, http }) => clicks.pipe(mergeMap((page) => slow(http, page))),

  /** The click emits at once, with the latest value of a timer running since subscription. */
  'with-latest-from': ({ clicks }) =>
    clicks.pipe(
      withLatestFrom(timer(0, 1000)),
      map(([page]) => page),
    ),

  /**
   * Each click pairs with the next tick of an interval running since subscription. The interval
   * is slower than the matrix clicks, so its buffer is empty and each click waits for a tick.
   */
  zip: ({ clicks }) => zip(clicks, interval(1500)).pipe(map(([page]) => page)),

  'combine-latest': ({ clicks }) =>
    defer(() => {
      const filters = new BehaviorSubject({ sort: 'recent' });
      return combineLatest([clicks, filters]).pipe(map(([page]) => page));
    }),

  /** The click sets a signal; toObservable() emits it from an effect. */
  'to-observable': ({ clicks, injector }) =>
    defer(() => {
      const selected = signal<{ page: string } | undefined>(undefined);
      return merge(
        clicks.pipe(
          tap((page) => selected.set({ page })),
          ignoreElements(),
        ),
        toObservable(selected, { injector }).pipe(
          filter((value) => value !== undefined),
          map(({ page }) => page),
        ),
      );
    }),

  /**
   * An interval running since subscription feeds a Subject. The click awaits
   * firstValueFrom(ticks), so the Promise is created and awaited in the click's task, and
   * resolved in the interval's.
   */
  'first-value-from': ({ clicks }) =>
    defer(() => {
      const ticks = new Subject<number>();
      return alongside(
        interval(POLL_MS).pipe(tap(ticks)),
        clicks.pipe(
          concatMap(async (page) => {
            await firstValueFrom(ticks);
            return page;
          }),
        ),
      );
    }),

  /** As O21, but the click subscribes to the same Subject directly: ticks.pipe(take(1)). */
  'subject-take-1': ({ clicks }) =>
    defer(() => {
      const ticks = new Subject<number>();
      return alongside(
        interval(POLL_MS).pipe(tap(ticks)),
        clicks.pipe(switchMap((page) => ticks.pipe(take(1), map(() => page)))),
      );
    }),

  /** The first request for each click fails with 503; retry() requests again 300 ms later. */
  retry: ({ clicks, http }) =>
    clicks.pipe(
      switchMap((page) =>
        http
          .get('/api/timing/flaky', { params: { id: crypto.randomUUID() } })
          .pipe(
            retry({ count: 1, delay: 300 }),
            map(() => page),
          ),
      ),
    ),

  /**
   * A shared interval, kept running since subscription by another subscriber (like a live
   * ticker on the page). The click subscribes to it with take(1).
   */
  share: ({ clicks }) =>
    defer(() => {
      const ticks = interval(POLL_MS).pipe(share());
      return alongside(ticks, clicks.pipe(switchMap((page) => ticks.pipe(take(1), map(() => page)))));
    }),
};
