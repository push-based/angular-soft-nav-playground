/**
 * Just enough of the WICG Observable API (https://wicg.github.io/observable/) for A6 and A7.
 * Chrome ships it from 135; TypeScript's DOM lib doesn't declare it yet. Types stay local to this
 * folder instead of augmenting the global EventTarget.
 */

type ObservableInput<T> = NativeObservable<T> | PromiseLike<T> | Iterable<T> | AsyncIterable<T>;

interface Observer<T> {
  next?(value: T): void;
  error?(error: unknown): void;
  complete?(): void;
}

export interface NativeObservable<T> {
  map<R>(mapper: (value: T, index: number) => R): NativeObservable<R>;
  filter<S extends T>(predicate: (value: T, index: number) => value is S): NativeObservable<S>;
  filter(predicate: (value: T, index: number) => boolean): NativeObservable<T>;
  /** The mapper's result goes through Observable.from(), so a Promise works. */
  switchMap<R>(mapper: (value: T, index: number) => ObservableInput<R>): NativeObservable<R>;
  subscribe(observer?: ((value: T) => void) | Observer<T>, options?: { signal?: AbortSignal }): void;
}

type WithWhen = EventTarget & {
  when(type: string, options?: { capture?: boolean; passive?: boolean }): NativeObservable<Event>;
};

/** Whether this browser has EventTarget.prototype.when(). */
export const supportsWhen = (target: EventTarget): target is WithWhen =>
  typeof (target as Partial<WithWhen>).when === 'function';
