import type { Routes } from '@angular/router';
import { pages } from '../scenario-routes';

/** RT10's child routes, loaded with loadChildren the first time the async canMatch lets them. */
export default pages() satisfies Routes;
