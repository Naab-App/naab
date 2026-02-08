import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { visitsQueryOptions } from './query-options';
import { functions } from './requests';

export * from './types';

export const visits = {
  hooks,
  keys,
  queryOptions: visitsQueryOptions,
  functions,
  cacheUtils,
};

export { visitsKeys } from './keys';
export {
  getVisitsFn,
  getVisitFn,
  createVisitFn,
  updateVisitFn,
  deleteVisitFn,
  addToothTreatmentFn,
  updateToothTreatmentFn,
  removeToothTreatmentFn,
  getToothHistoryFn,
  syncVisitInvoicesFn,
} from './requests';
export {
  visitsListQueryOptions,
  visitDetailQueryOptions,
  toothHistoryQueryOptions,
} from './query-options';
