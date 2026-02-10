import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './cache-utils';
export * from './types';

export const dentists = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { dentistsKeys } from './keys';
export {
  dentistsListQueryOptions,
  dentistsSummaryQueryOptions
} from './query-options';
export {
  createDentistFn,
  deleteDentistFn,
  getDentistFn,
  getDentistScheduleFn,
  getDentistsFn,
  getDentistsSummaryFn,
  getEligibleMembersFn,
  promoteMemberFn,
  restoreDentistFn,
  updateDentistFn
} from './requests';
