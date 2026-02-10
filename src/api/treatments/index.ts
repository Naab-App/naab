import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export type { TreatmentOptimisticContext } from './cache-utils';
export * from './types';

export const treatments = {
  hooks,
  keys,
  queryOptions,
  functions,
  cacheUtils
};

export { treatmentsKeys } from './keys';
export {
  treatmentDetailQueryOptions,
  treatmentsListQueryOptions,
  treatmentsSummaryQueryOptions
} from './query-options';
export {
  createTreatmentFn,
  getTreatmentFn,
  getTreatmentsFn,
  getTreatmentsSummaryFn,
  updateTreatmentFn
} from './requests';
