/**
 * Types for the whole WICG Observable API (https://wicg.github.io/observable/) as Chrome ships it
 * (135+), plus the few helpers the scenarios share. TypeScript's DOM lib doesn't declare the API
 * yet. The types stay local to this folder instead of augmenting the global EventTarget.
 *
 * Checked against Chrome 158: every member below exists. One difference from the spec: Chrome's
 * takeUntil() only takes an Observable (the spec converts any value with Observable.from()), so a
 * Promise notifier throws a TypeError.
 */

/** What Observable.from(), and the mappers of flatMap()/switchMap()/catch(), accept. */
export type ObservableInput<T> =
  | NativeObservable<T>
  | PromiseLike<T>
  | Iterable<T>
  | AsyncIterable<T>;

/** https://wicg.github.io/observable/#dictdef-observer */
export interface Observer<T> {
  next?(value: T): void;
  error?(error: unknown): void;
  complete?(): void;
}

/** https://wicg.github.io/observable/#dictdef-subscribeoptions */
export interface SubscribeOptions {
  signal?: AbortSignal;
}

/** https://wicg.github.io/observable/#dictdef-observableinspector */
export interface ObservableInspector<T> {
  next?(value: T): void;
  error?(error: unknown): void;
  complete?(): void;
  /** Called when the subscription starts, before the source is subscribed. */
  subscribe?(): void;
  /** Called with the abort reason when the consumer unsubscribes (not when the producer ends). */
  abort?(reason: unknown): void;
}

/** https://wicg.github.io/observable/#subscriber-api */
export interface Subscriber<T> {
  next(value: T): void;
  error(error: unknown): void;
  complete(): void;
  /** Runs when the subscription ends: complete, error, or the consumer aborting. */
  addTeardown(teardown: () => void): void;
  readonly active: boolean;
  /** Aborted when the subscription ends, e.g. to cancel a fetch() the producer started. */
  readonly signal: AbortSignal;
}

/** https://wicg.github.io/observable/#observable */
export interface NativeObservable<T> {
  subscribe(observer?: ((value: T) => void) | Observer<T>, options?: SubscribeOptions): void;

  // Operators that return an Observable.
  takeUntil(notifier: NativeObservable<unknown>): NativeObservable<T>;
  map<R>(mapper: (value: T, index: number) => R): NativeObservable<R>;
  filter<S extends T>(predicate: (value: T, index: number) => value is S): NativeObservable<S>;
  filter(predicate: (value: T, index: number) => boolean): NativeObservable<T>;
  take(amount: number): NativeObservable<T>;
  drop(amount: number): NativeObservable<T>;
  /** Subscribes to one inner Observable at a time and queues the rest, like RxJS concatMap. */
  flatMap<R>(mapper: (value: T, index: number) => ObservableInput<R>): NativeObservable<R>;
  /** Aborts the current inner Observable when the next value arrives. */
  switchMap<R>(mapper: (value: T, index: number) => ObservableInput<R>): NativeObservable<R>;
  inspect(inspector?: ((value: T) => void) | ObservableInspector<T>): NativeObservable<T>;
  catch<R>(handler: (error: unknown) => ObservableInput<R>): NativeObservable<T | R>;
  finally(callback: () => void): NativeObservable<T>;

  // Operators that return a Promise. Each subscribes, and the signal unsubscribes (and rejects).
  toArray(options?: SubscribeOptions): Promise<T[]>;
  forEach(callback: (value: T, index: number) => void, options?: SubscribeOptions): Promise<void>;
  every(predicate: (value: T, index: number) => boolean, options?: SubscribeOptions): Promise<boolean>;
  first(options?: SubscribeOptions): Promise<T>;
  last(options?: SubscribeOptions): Promise<T>;
  find<S extends T>(
    predicate: (value: T, index: number) => value is S,
    options?: SubscribeOptions,
  ): Promise<S | undefined>;
  find(predicate: (value: T, index: number) => boolean, options?: SubscribeOptions): Promise<T | undefined>;
  some(predicate: (value: T, index: number) => boolean, options?: SubscribeOptions): Promise<boolean>;
  reduce<R>(
    reducer: (accumulator: R, value: T, index: number) => R,
    initialValue: R,
    options?: SubscribeOptions,
  ): Promise<R>;
}

/** The constructor and Observable.from(): https://wicg.github.io/observable/#dom-observable-from */
export interface NativeObservableConstructor {
  new <T>(subscribe: (subscriber: Subscriber<T>) => void): NativeObservable<T>;
  from<T>(value: ObservableInput<T>): NativeObservable<T>;
}

/** https://wicg.github.io/observable/#dictdef-observableeventlisteneroptions */
export interface ObservableEventListenerOptions {
  capture?: boolean;
  passive?: boolean;
}

/** An EventTarget with when(): https://wicg.github.io/observable/#dom-eventtarget-when */
export type WithWhen = EventTarget & {
  when<E extends Event = Event>(type: string, options?: ObservableEventListenerOptions): NativeObservable<E>;
};

/** Whether this browser has EventTarget.prototype.when(). */
export const supportsWhen = (target: EventTarget): target is WithWhen =>
  typeof (target as Partial<WithWhen>).when === 'function';

/** The browser's Observable. Only call this in the browser, after checking supportsWhen(). */
export const nativeObservable = (): NativeObservableConstructor =>
  (globalThis as unknown as { Observable: NativeObservableConstructor }).Observable;

/** The scenario page a click asks for: the `data-page` of the clicked button or link, if any. */
export const pageOf = (event: Event): string | undefined =>
  event.target instanceof Element
    ? event.target.closest<HTMLElement>('[data-page]')?.dataset['page']
    : undefined;

export const isPage = (page: string | undefined): page is string => page !== undefined;
