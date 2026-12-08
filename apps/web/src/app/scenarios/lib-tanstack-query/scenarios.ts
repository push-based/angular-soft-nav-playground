import type { Scenario } from '../scenario';

const library = 'TanStack Query';

const docs = {
  mutations: {
    label: 'TanStack Query Angular docs: mutations, mutate() callbacks and mutateAsync',
    url: 'https://tanstack.com/query/latest/docs/framework/angular/guides/mutations',
  },
  invalidations: {
    label: 'TanStack Query Angular docs: invalidations from mutations',
    url: 'https://tanstack.com/query/latest/docs/framework/angular/guides/invalidations-from-mutations',
  },
  polling: {
    label: 'TanStack Query Angular docs: polling with refetchInterval',
    url: 'https://tanstack.com/query/latest/docs/framework/angular/guides/polling',
  },
  dependentQueries: {
    label: 'TanStack Query Angular docs: dependent queries with enabled',
    url: 'https://tanstack.com/query/latest/docs/framework/angular/guides/dependent-queries',
  },
  lazyQueries: {
    label: 'TanStack Query Angular docs: lazy queries, enabled from a signal',
    url: 'https://tanstack.com/query/latest/docs/framework/angular/guides/disabling-queries',
  },
  autoRefetching: {
    label: 'TanStack Query Angular example: auto-refetching (refetchInterval + mutation + invalidateQueries)',
    url: 'https://github.com/TanStack/query/blob/main/examples/angular/auto-refetching/src/app/components/auto-refetching.component.ts',
  },
  observerSource: {
    label: 'Query Core source: onQueryUpdate() recreates the refetchInterval timer',
    url: 'https://github.com/TanStack/query/blob/main/packages/query-core/src/queryObserver.ts',
  },
};

export const scenarios: Scenario[] = [
  {
    id: 'T1',
    library,
    path: 'tanstack-mutate',
    title: 'TanStack Query: mutate() with onSuccess → navigate',
    description:
      "The control. The click calls mutation.mutate(undefined, { onSuccess }) on an injectMutation that POSTs an order (300 ms); onSuccess calls router.navigate(). Query Core calls it from the mutation's promise chain once the POST resolves.",
    links: [docs.mutations],
  },
  {
    id: 'T2',
    library,
    path: 'tanstack-mutate-async',
    title: 'TanStack Query: await mutateAsync() with an invalidating onSuccess',
    description:
      "The page lists orders with injectQuery(['orders']). The mutation's onSuccess returns queryClient.invalidateQueries(['orders']), so the mutation stays pending until the list has refetched; the click handler awaits mutateAsync() and then navigates. The order count repaints before the URL changes.",
    links: [docs.mutations, docs.invalidations],
  },
  {
    id: 'T3',
    library,
    path: 'tanstack-poll-enabled',
    title: 'TanStack Query: a poll the click enables',
    description:
      "The click starts a job (injectMutation) and puts its id in a signal. The job query's key and `enabled` read that signal, so it starts polling every 500 ms, with a refetchInterval function that returns false once the job is complete (1.5 s). An effect() navigates when the query's data says complete.",
    links: [docs.polling, docs.dependentQueries, docs.lazyQueries, docs.mutations],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: 'T4a',
    library,
    path: 'tanstack-poll-running',
    title: 'TanStack Query: a poll that was already running',
    description:
      "The page polls the job list (injectQuery(['jobs']), refetchInterval 1000) from the moment it renders. The click only starts a job with injectMutation and records its id; an effect() navigates once a later poll shows the job complete. Nothing the click does touches the polling query.",
    links: [docs.polling, docs.mutations],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: 'T4b',
    library,
    path: 'tanstack-poll-running-invalidate',
    title: 'TanStack Query: a running poll the mutation invalidates',
    description:
      "As T4a, but the mutation's onSuccess also calls queryClient.invalidateQueries(['jobs']), as in the auto-refetching example. Query Core clears and recreates the observer's refetchInterval timer on every query update, so the invalidation restarts the interval from the click's async work; the poll that finds the job complete runs on that new interval.",
    links: [docs.autoRefetching, docs.invalidations, docs.polling, docs.observerSource],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
];
