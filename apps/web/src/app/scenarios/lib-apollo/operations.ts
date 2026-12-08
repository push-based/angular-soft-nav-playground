import { gql } from 'apollo-angular';

export interface Order {
  __typename: 'Order';
  id: string;
}

export interface Job {
  __typename: 'Job';
  id: string;
  status: 'RUNNING' | 'COMPLETE';
}

/** G1, G2. */
export const PLACE_ORDER = gql<{ placeOrder: Order }, Record<string, never>>`
  mutation PlaceOrder {
    placeOrder {
      id
    }
  }
`;

/** G2: the list the mutation refetches by name. */
export const ORDERS = gql<{ orders: Order[] }, Record<string, never>>`
  query Orders {
    orders {
      id
    }
  }
`;

/** G3, G4. */
export const START_JOB = gql<{ startJob: Job }, Record<string, never>>`
  mutation StartJob {
    startJob {
      id
      status
    }
  }
`;

/** G3, G4: the job list the page polls. */
export const JOBS = gql<{ jobs: Job[] }, Record<string, never>>`
  query Jobs {
    jobs {
      id
      status
    }
  }
`;
