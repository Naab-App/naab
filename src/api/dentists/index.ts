import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export * from './cache-utils';

export const dentists = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { dentistsKeys } from './keys';
export {
  getDentistsFn,
  getDentistsSummaryFn,
  getDentistFn,
  createDentistFn,
  updateDentistFn,
  deleteDentistFn,
  restoreDentistFn,
  getDentistScheduleFn,
  getEligibleMembersFn,
  promoteMemberFn
} from './requests';
export {
  dentistsListQueryOptions,
  dentistsSummaryQueryOptions
} from './query-options';
