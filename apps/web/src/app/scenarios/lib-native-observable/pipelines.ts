import { HttpClient } from '@angular/common/http';
import type { Injector, WritableSignal } from '@angular/core';
import { map, Observable as RxObservable, switchMap } from 'rxjs';
import { JOB_MS, type JobStatus, statusUrl } from '../polling/job-status';
import {
  isPage,
  type NativeObservable,
  type NativeObservableConstructor,
  nativeObservable,
  pageOf,
  type WithWhen,
} from './native-observable';

/** What a pipeline gets from NativePagesScenario once its buttons are in the DOM. */
export interface PipelineContext {
  /** The scenario's host element; its buttons carry `data-page`. */
  host: HTMLElement & WithWhen;
  /** Aborted when the scenario is destroyed. */
  signal: AbortSignal;
  /** router.navigate([page], { relativeTo: the scenario route }). */
  navigate(page: string): void;
  /** The page whose button is armed and waits for a second click (NO5 only). */
  armed: WritableSignal<string | null>;
  injector: Injector;
}

/** Wires one scenario's native Observable chain between the click and navigate(). */
export type Pipeline = (ctx: PipelineContext) => void;

const Observable = (): NativeObservableConstructor => nativeObservable();

/** The page the clicked button asks for, from every click on the host. */
const pageClicks = (host: WithWhen): NativeObservable<string> =>
  host.when('click').map(pageOf).filter(isPage);

/** fetch() → JSON, the way MDN's switchMap() example does it. */
const fetchJson = <T>(url: string, init?: RequestInit): Promise<T> =>
  fetch(url, init).then((response) => {
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json() as Promise<T>;
  });

/**
 * A producer built with the constructor, like RxJS timer(0, ms): emits at once, then every `ms`.
 * The interval starts on subscribe and addTeardown() clears it when the subscription ends.
 */
export const every = (ms: number): NativeObservable<number> =>
  new (Observable())<number>((subscriber) => {
    let tick = 0;
    subscriber.next(tick++);
    const id = setInterval(() => subscriber.next(tick++), ms);
    subscriber.addTeardown(() => clearInterval(id));
  });

/**
 * One GET as an Observable: subscriber.signal aborts the fetch() when the subscription ends (e.g.
 * switchMap moving on), and the response goes out through next(), complete() or error().
 */
export const getJson = <T>(url: string): NativeObservable<T> =>
  new (Observable())<T>((subscriber) => {
    fetchJson<T>(url, { signal: subscriber.signal }).then(
      (value) => {
        subscriber.next(value);
        subscriber.complete();
      },
      (error: unknown) => subscriber.error(error),
    );
  });

/**
 * NO1 (was A6). One delegated subscription, host.when('click').map().filter(), like the
 * explainer's "track all link clicks within a container" example; navigate() runs in the
 * subscriber, synchronously inside the click's dispatch.
 */
export const whenClick: Pipeline = ({ host, signal, navigate }) =>
  pageClicks(host).subscribe(navigate, { signal });

/**
 * NO2 (was A7). As NO1, with switchMap() to a fetch() of /api/slow (300 ms) first. The mapper
 * returns a Promise, which switchMap converts with Observable.from(); navigate() runs in the
 * fetch's promise reaction.
 */
export const switchMapFetch: Pipeline = ({ host, signal, navigate }) =>
  pageClicks(host)
    .switchMap((page) => fetchJson('/api/slow?ms=300').then(() => page))
    .subscribe(navigate, { signal });

/**
 * NO3. flatMap() to a fetch(): the native flatMap subscribes to one inner Observable at a time and
 * queues the rest (RxJS concatMap), so every click's save runs, in order. navigate() runs in the
 * fetch's promise reaction.
 */
export const flatMapFetch: Pipeline = ({ host, signal, navigate }) =>
  pageClicks(host)
    .flatMap((page) => fetchJson('/api/slow?ms=300').then(() => page))
    .subscribe(navigate, { signal });

/**
 * NO4. takeUntil() a teardown signal instead of passing { signal } to subscribe(); inspect() logs
 * and marks the button aria-busy; the inner request times out (AbortSignal.timeout, 250 ms on a
 * 2 s endpoint) and catch() recovers with a fallback request (/api/slow, 100 ms); finally() clears
 * aria-busy however the request ends. navigate() runs in the fallback fetch's promise reaction.
 */
export const takeUntilCatchFinally: Pipeline = ({ host, signal, navigate }) => {
  const destroyed = (signal as unknown as WithWhen).when('abort');
  const busy = (page: string, on: boolean) =>
    host.querySelector(`[data-page="${page}"]`)?.toggleAttribute('aria-busy', on);
  pageClicks(host)
    .takeUntil(destroyed)
    .inspect({
      next: (page) => {
        console.info(`[NO4] click → page ${page}`);
        busy(page, true);
      },
      complete: () => console.info('[NO4] torn down'),
    })
    .switchMap((page) =>
      Observable()
        .from(fetchJson('/api/slow?ms=2000', { signal: AbortSignal.timeout(250) }))
        .catch((error) => {
          console.info(`[NO4] primary request failed (${(error as Error).name}), using the fallback`);
          return fetchJson('/api/slow?ms=100');
        })
        .map(() => page)
        .finally(() => busy(page, false)),
    )
    .subscribe(navigate);
};

/**
 * NO5. "Click again to confirm": per button, when('click').take(1) arms it (relabels it), and
 * when('click').drop(1).take(1) navigates on the second click, synchronously in that click's
 * dispatch. Every button re-arms after a navigation.
 */
export const dropTakeConfirm: Pipeline = ({ host, signal, navigate, armed }) => {
  let round: AbortController | undefined;
  const arm = () => {
    round?.abort();
    round = new AbortController();
    const options = { signal: AbortSignal.any([signal, round.signal]) };
    armed.set(null);
    for (const button of host.querySelectorAll<HTMLElement>('[data-page]')) {
      const page = button.dataset['page']!;
      const clicks = (button as unknown as WithWhen).when('click');
      clicks.take(1).subscribe(() => armed.set(page), options);
      clicks
        .drop(1)
        .take(1)
        .subscribe(() => {
          navigate(page);
          arm();
        }, options);
    }
  };
  arm();
};

/**
 * NO6. An async loop: `for (;;) { const event = await host.when('click').first(); … }`. first()
 * resolves its Promise inside the click's dispatch; navigate() runs in the await's continuation,
 * a microtask whose reaction was registered before the click, at the previous iteration.
 */
export const firstLoop: Pipeline = ({ host, signal, navigate }) => {
  void (async () => {
    for (;;) {
      const event = await host.when('click').first({ signal });
      const page = pageOf(event);
      if (page) navigate(page);
    }
  })().catch(() => {
    // The signal aborted: the scenario was destroyed.
  });
};

/**
 * NO7. As NO6 with find(): `await host.when('click').find(isNavButton)` skips clicks elsewhere in
 * the host. navigate() runs in the await's continuation.
 */
export const findLoop: Pipeline = ({ host, signal, navigate }) => {
  void (async () => {
    for (;;) {
      const event = await host.when('click').find((e) => pageOf(e) !== undefined, { signal });
      if (event) navigate(pageOf(event)!);
    }
  })().catch(() => {});
};

/**
 * NO8. forEach(): `await clicks.forEach(navigate, { signal })`. The callback runs synchronously in
 * each click's dispatch; the Promise only settles when the stream ends (here: rejects on abort).
 */
export const forEachClick: Pipeline = ({ host, signal, navigate }) => {
  void (async () => {
    await pageClicks(host).forEach(navigate, { signal });
  })().catch(() => {});
};

/**
 * NO10. A poll started by the click, like 5a: switchMap(() => every(500) → getJson(/api/status)
 * → filter(done) → take(1)). The interval is created inside the click's dispatch; navigate() runs
 * in the reaction to the status fetch started by a later tick (job takes 1.5 s).
 */
// #region snippet: native-polling-click
export const pollingClick: Pipeline = ({ host, signal, navigate }) =>
  pageClicks(host)
    .switchMap((page) => {
      const readyAt = Date.now() + JOB_MS;
      return every(500) // snippet: highlight
        .switchMap(() => getJson<JobStatus>(statusUrl(readyAt)))
        .filter((status) => status.done)
        .take(1)
        .map(() => page);
    })
    .subscribe(navigate, { signal }); // snippet: highlight
// #endregion

/**
 * NO11. The native form of the polling bug (5b): an every(1000) poll subscribed at init. The click
 * only records the page it waits for; a later tick fetches /api/status and navigate() runs in that
 * fetch's reaction, which descends from the init, not from the click.
 */
// #region snippet: native-polling-background
export const pollingBackground: Pipeline = ({ host, signal, navigate }) => {
  type Job = { page: string; readyAt: number };
  let pending: Job | null = null;
  pageClicks(host).subscribe((page) => (pending = { page, readyAt: Date.now() + JOB_MS }), { signal });
  every(1000) // snippet: highlight
    .map(() => pending)
    .filter((job): job is Job => job !== null)
    .switchMap((job) =>
      getJson<JobStatus>(statusUrl(job.readyAt))
        .filter((status) => status.done)
        .map(() => job),
    )
    .subscribe((job) => {
      if (pending !== job) return;
      pending = null;
      navigate(job.page); // snippet: highlight
    }, { signal });
};
// #endregion

/**
 * NO12. Observable.from(a Promise): the pages this user may open come from /api/native/pages,
 * fetched once at init. Each click maps through Observable.from(thatPromise); the Promise is
 * already settled, so navigate() runs in a microtask whose reaction the click registered.
 */
export const fromPromise: Pipeline = ({ host, signal, navigate }) => {
  const allowed = fetchJson<{ pages: string[] }>('/api/native/pages');
  pageClicks(host)
    .switchMap((page) =>
      Observable()
        .from(allowed)
        .map(({ pages }) => (pages.includes(page) ? page : 'a')),
    )
    .subscribe(navigate, { signal });
};

/**
 * NO13. Observable.from(an async iterable): the click fetches /api/native/stream, which streams
 * NDJSON lines over ~300 ms; Observable.from(response.body) reads the ReadableStream to the end and
 * reduce() joins the text. navigate() runs once the last chunk is read.
 */
export const fromStream: Pipeline = ({ host, signal, navigate }) =>
  pageClicks(host)
    .switchMap((page) =>
      Observable()
        .from(fetch(`/api/native/stream?page=${page}`))
        .switchMap((response) =>
          Observable()
            .from(response.body!.pipeThrough(new TextDecoderStream()))
            .reduce((text, chunk) => text + chunk, ''),
        )
        .map((text) => {
          const lines = text.trim().split('\n');
          return (JSON.parse(lines.at(-1)!) as { page: string }).page;
        }),
    )
    .subscribe(navigate, { signal });

/**
 * NO18. Interop: the native when('click') wrapped in an RxJS Observable (the migration path), then
 * RxJS switchMap to HttpClient (/api/slow, 300 ms). navigate() runs in HttpClient's fetch
 * reaction.
 */
export const rxjsInterop: Pipeline = ({ host, signal, navigate, injector }) => {
  const http = injector.get(HttpClient);
  const clicks$ = new RxObservable<string>((subscriber) => {
    const controller = new AbortController();
    // Arrow functions, not `subscriber` itself: the native subscribe() calls the observer's
    // methods without `this`, and RxJS's Subscriber methods need it.
    pageClicks(host).subscribe(
      {
        next: (page) => subscriber.next(page),
        error: (error) => subscriber.error(error),
        complete: () => subscriber.complete(),
      },
      { signal: controller.signal },
    );
    return () => controller.abort();
  });
  const subscription = clicks$
    .pipe(switchMap((page) => http.get('/api/slow?ms=300').pipe(map(() => page))))
    .subscribe(navigate);
  signal.addEventListener('abort', () => subscription.unsubscribe());
};

/** NO15. Delegation at document level: document.when('click'), kept to this scenario's buttons. */
export const documentWhen: Pipeline = ({ host, signal, navigate }) =>
  (document as unknown as WithWhen)
    .when('click')
    .filter((event) => event.target instanceof Node && host.contains(event.target))
    .map(pageOf)
    .filter(isPage)
    .subscribe(navigate, { signal });

/**
 * NO17. when('click', { capture: true }): the buttons stop propagation in their own (click)
 * handler, as some component libraries do, so a bubbling delegate never sees them; the capturing
 * one runs first, on the way down. navigate() runs synchronously in the capture listener.
 */
export const captureClick: Pipeline = ({ host, signal, navigate }) =>
  host
    .when('click', { capture: true })
    .map(pageOf)
    .filter(isPage)
    .subscribe(navigate, { signal });
