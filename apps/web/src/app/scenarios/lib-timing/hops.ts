/**
 * The async hops of the P scenarios: what runs between a (click) and router.navigate(). Each one
 * is a `Hop`, `(navigate) => void`, that the click calls with a function calling the router.
 *
 * Some hops need something set up before the click: a MessageChannel or Worker created at init,
 * as libraries do, or a poll that was already running. Those are `PreparedHop`s: `prepare()` runs
 * once in the browser when the scenario renders, and returns the hop and a cleanup.
 */

export type Navigate = () => void;
export type Hop = (navigate: Navigate) => void;
export interface PreparedHop {
  prepare(): { hop: Hop; stop: () => void };
}

/** The period of the polls that predate the click (P24–P26). */
const POLL_MS = 500;

/** Calls `navigate` for each id that comes back, from whatever task delivers it. */
function byId() {
  let next = 0;
  const pending = new Map<number, Navigate>();
  return {
    add(navigate: Navigate): number {
      pending.set(++next, navigate);
      return next;
    },
    run(id: unknown): void {
      const navigate = pending.get(id as number);
      pending.delete(id as number);
      navigate?.();
    },
  };
}

/** A module worker from a Blob URL that echoes every message. */
function echoWorker() {
  const url = URL.createObjectURL(
    new Blob(['self.onmessage = (event) => self.postMessage(event.data);'], { type: 'text/javascript' }),
  );
  const worker = new Worker(url, { type: 'module' });
  return {
    worker,
    stop: () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    },
  };
}

/** Opens the scenarios' database; `read` gets one key once it's open. */
function openDb() {
  const open = indexedDB.open('lib-timing', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('kv');
  return {
    read(handle: (request: IDBRequest) => void): void {
      const read = () => handle(open.result.transaction('kv').objectStore('kv').get('page'));
      if (open.readyState === 'done') read();
      else open.addEventListener('success', read);
    },
    close: () => {
      if (open.readyState === 'done') open.result.close();
    },
  };
}

export const HOPS: Record<string, Hop | PreparedHop> = {
  sync: (navigate) => navigate(),

  'queue-microtask': (navigate) => queueMicrotask(navigate),

  'promise-then': (navigate) => void Promise.resolve().then(navigate),

  await: async (navigate) => {
    await Promise.resolve();
    navigate();
  },

  /** An observer created at init; the click changes an attribute it watches. */
  'mutation-observer': {
    prepare() {
      const node = document.createElement('div');
      let pending: Navigate | undefined;
      const observer = new MutationObserver(() => {
        const navigate = pending;
        pending = undefined;
        navigate?.();
      });
      observer.observe(node, { attributes: true });
      let n = 0;
      return {
        hop: (navigate) => {
          pending = navigate;
          node.setAttribute('data-n', String(++n));
        },
        stop: () => observer.disconnect(),
      };
    },
  },

  'set-timeout-0': (navigate) => void setTimeout(navigate, 0),

  'set-timeout-300': (navigate) => void setTimeout(navigate, 300),

  'set-interval': (navigate) => {
    const id = setInterval(() => {
      clearInterval(id);
      navigate();
    }, 100);
  },

  raf: (navigate) => void requestAnimationFrame(() => navigate()),

  'double-raf': (navigate) =>
    void requestAnimationFrame(() => requestAnimationFrame(() => navigate())),

  'idle-callback': (navigate) => void requestIdleCallback(() => navigate()),

  /** One channel created at init, like React's scheduler and RxAngular's. */
  'message-channel': {
    prepare() {
      const channel = new MessageChannel();
      const pending = byId();
      channel.port1.onmessage = (event) => pending.run(event.data);
      return {
        hop: (navigate) => channel.port2.postMessage(pending.add(navigate)),
        stop: () => {
          channel.port1.close();
          channel.port2.close();
        },
      };
    },
  },

  /** A message listener added at init; the click posts to its own window. */
  'window-post-message': {
    prepare() {
      const pending = byId();
      const onMessage = (event: MessageEvent) => {
        if (event.source === window && event.data?.timingHop) pending.run(event.data.timingHop);
      };
      window.addEventListener('message', onMessage);
      return {
        hop: (navigate) => window.postMessage({ timingHop: pending.add(navigate) }, location.origin),
        stop: () => window.removeEventListener('message', onMessage),
      };
    },
  },

  /** Two BroadcastChannels on one name, opened at init; the click posts on one, the other hears it. */
  'broadcast-channel': {
    prepare() {
      const sender = new BroadcastChannel('lib-timing');
      const receiver = new BroadcastChannel('lib-timing');
      const pending = byId();
      receiver.onmessage = (event) => pending.run(event.data);
      return {
        hop: (navigate) => sender.postMessage(pending.add(navigate)),
        stop: () => {
          sender.close();
          receiver.close();
        },
      };
    },
  },

  'post-task-user-visible': (navigate) =>
    void scheduler.postTask(navigate, { priority: 'user-visible' }),

  'post-task-background': (navigate) =>
    void scheduler.postTask(navigate, { priority: 'background' }),

  'scheduler-yield': async (navigate) => {
    await scheduler.yield();
    navigate();
  },

  fetch: async (navigate) => {
    await (await fetch('/api/slow?ms=300')).json();
    navigate();
  },

  xhr: (navigate) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/slow?ms=300');
    xhr.addEventListener('load', () => navigate());
    xhr.send();
  },

  /** A module worker from a Blob URL, started at init; the click posts it a message it echoes. */
  worker: {
    prepare() {
      const echo = echoWorker();
      const pending = byId();
      echo.worker.onmessage = (event) => pending.run(event.data);
      return { hop: (navigate) => echo.worker.postMessage(pending.add(navigate)), stop: echo.stop };
    },
  },

  /**
   * The same worker, Comlink style: the click creates a Promise, the worker's reply resolves it
   * from the message event, and the click awaits it.
   */
  'worker-promise': {
    prepare() {
      const echo = echoWorker();
      const pending = byId();
      echo.worker.onmessage = (event) => pending.run(event.data);
      const call = () =>
        new Promise<void>((resolve) => echo.worker.postMessage(pending.add(resolve)));
      return {
        hop: async (navigate) => {
          await call();
          navigate();
        },
        stop: echo.stop,
      };
    },
  },

  /** A database opened at init; the click reads one key, and its success event navigates. */
  indexeddb: {
    prepare() {
      const db = openDb();
      return {
        hop: (navigate) =>
          db.read((request) => {
            request.onsuccess = () => navigate();
          }),
        stop: db.close,
      };
    },
  },

  /** As indexeddb, but the request is wrapped in a Promise the click awaits, like the idb library. */
  'indexeddb-promise': {
    prepare() {
      const db = openDb();
      return {
        hop: async (navigate) => {
          await new Promise((resolve, reject) =>
            db.read((request) => {
              request.onsuccess = () => resolve(request.result);
              request.onerror = () => reject(request.error);
            }),
          );
          navigate();
        },
        stop: db.close,
      };
    },
  },

  digest: async (navigate) => {
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode('soft-nav'));
    navigate();
  },

  'web-locks': (navigate) => void navigator.locks.request('lib-timing', () => navigate()),

  /** The click awaits the Promise request() returns, and navigates after the lock is released. */
  'web-locks-promise': async (navigate) => {
    await navigator.locks.request('lib-timing', async () => {});
    navigate();
  },

  'view-transition': (navigate) => {
    if (!document.startViewTransition) {
      navigate();
      return;
    }
    document.startViewTransition(() => navigate());
  },

  // #region snippet: async-interval-flag
  /** A poll started at init. The click only sets the flag; the next tick navigates. */
  'interval-flag': {
    prepare() {
      let pending: Navigate | undefined;
      const id = setInterval(() => { // snippet: highlight
        const navigate = pending;
        pending = undefined;
        navigate?.();
      }, POLL_MS);
      return {
        hop: (navigate) => (pending = navigate), // snippet: highlight
        stop: () => clearInterval(id),
      };
    },
  },
  // #endregion

  // #region snippet: async-interval-promise
  /** A poll started at init resolves the Promise the click awaits. */
  'interval-promise': {
    prepare() {
      let waiting: (() => void)[] = [];
      const id = setInterval(() => {
        const resolvers = waiting;
        waiting = [];
        for (const resolve of resolvers) resolve();
      }, POLL_MS);
      return {
        hop: async (navigate) => {
          await new Promise<void>((resolve) => waiting.push(resolve)); // snippet: highlight
          navigate(); // snippet: highlight
        },
        stop: () => clearInterval(id),
      };
    },
  },
  // #endregion

  // #region snippet: async-interval-callback
  /** A poll started at init calls back the listeners the click registered, once each. */
  'interval-callback': {
    prepare() {
      let listeners: Navigate[] = [];
      const id = setInterval(() => { // snippet: highlight
        const due = listeners;
        listeners = [];
        for (const listener of due) listener();
      }, POLL_MS);
      return {
        hop: (navigate) => void listeners.push(navigate), // snippet: highlight
        stop: () => clearInterval(id),
      };
    },
  },
  // #endregion
};
