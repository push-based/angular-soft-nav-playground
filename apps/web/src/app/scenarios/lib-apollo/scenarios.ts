import type { Scenario } from '../scenario';

const library = 'Apollo Angular';

const docs = {
  mutations: {
    label: 'Apollo Angular docs: calling mutations with apollo.mutate().subscribe()',
    url: 'https://the-guild.dev/graphql/apollo-angular/docs/data/mutations',
  },
  queries: {
    label: 'Apollo Angular docs: watchQuery, pollInterval, startPolling and refetch',
    url: 'https://the-guild.dev/graphql/apollo-angular/docs/data/queries',
  },
  refetchQueries: {
    label: 'Apollo Client docs: refetching queries after a mutation (refetchQueries)',
    url: 'https://www.apollographql.com/docs/react/data/mutations',
  },
  refetching: {
    label: 'Apollo Client docs: refetchQueries and awaitRefetchQueries',
    url: 'https://www.apollographql.com/docs/react/data/refetching',
  },
  pollingSource: {
    label: 'Apollo Client source: ObservableQuery.updatePolling(), a setTimeout chain',
    url: 'https://github.com/apollographql/apollo-client/blob/main/src/core/ObservableQuery.ts',
  },
};

export const scenarios: Scenario[] = [
  {
    id: 'G1',
    library,
    path: 'apollo-mutate',
    title: 'Apollo Angular: mutate() → navigate',
    description:
      'The control. The click calls apollo.mutate({ mutation: PlaceOrder }) against a small /graphql endpoint that answers after 300 ms, and the subscribe callback calls router.navigate().',
    links: [docs.mutations],
  },
  {
    id: 'G2',
    library,
    path: 'apollo-mutate-refetch-queries',
    title: 'Apollo Angular: mutate() with refetchQueries, then navigate',
    description:
      "The page watches the Orders query. The click runs PlaceOrder with refetchQueries: ['Orders'] and awaitRefetchQueries: true, so the mutation's Observable emits only after the list has refetched; the subscribe callback navigates. The order count repaints before the URL changes.",
    links: [docs.mutations, docs.refetchQueries, docs.refetching],
  },
  {
    id: 'G3',
    library,
    path: 'apollo-start-polling',
    title: 'Apollo Angular: startPolling() after the click',
    description:
      "The page watches the Jobs query, fetched once on render. The click runs the StartJob mutation; its callback calls queryRef.startPolling(500). The valueChanges subscriber navigates (and stops polling) once a poll shows the job COMPLETE, 1.5 s later.",
    links: [docs.queries, docs.mutations, docs.pollingSource],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
  {
    id: 'G4',
    library,
    path: 'apollo-poll-interval',
    title: 'Apollo Angular: a pollInterval query that was already polling',
    description:
      "The page's Jobs query has pollInterval: 500 and has polled since the page rendered. The click only runs the StartJob mutation and records the job; the valueChanges subscriber navigates once a later poll shows it COMPLETE. Apollo Client schedules each poll from the previous one's settled fetch, so the chain started before the click.",
    links: [docs.queries, docs.mutations, docs.pollingSource],
    test: { kind: 'pages', timeoutMs: 6000 },
  },
];
