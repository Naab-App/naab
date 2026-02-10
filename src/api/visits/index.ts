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
  cacheUtils
};

export { visitsKeys } from './keys';
export {
  toothHistoryQueryOptions,
  visitDetailQueryOptions,
  visitsListQueryOptions
} from './query-options';
export {
  addToothTreatmentFn,
  batchSyncFn,
  createVisitFn,
  deleteVisitFn,
  getToothHistoryFn,
  getVisitFn,
  getVisitsFn,
  removeToothTreatmentFn,
  syncVisitInvoicesFn,
  updateToothTreatmentFn,
  updateVisitFn
} from './requests';
