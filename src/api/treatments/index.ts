import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export type { TreatmentOptimisticContext } from './cache-utils';

export const treatments = {
  hooks,
  keys,
  queryOptions,
  functions,
  cacheUtils
};

export { treatmentsKeys } from './keys';
export {
  getTreatmentsFn,
  getTreatmentsSummaryFn,
  getTreatmentFn,
  createTreatmentFn,
  updateTreatmentFn
} from './requests';
export {
  treatmentsListQueryOptions,
  treatmentsSummaryQueryOptions,
  treatmentDetailQueryOptions
} from './query-options';
