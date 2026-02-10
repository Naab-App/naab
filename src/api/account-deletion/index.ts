import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';

export const accountDeletion = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { accountDeletionKeys } from './keys';
export {
  eligibleOwnersQueryOptions,
  ownedClinicsQueryOptions
} from './query-options';
export {
  getEligibleOwnersFn,
  getOwnedClinicsFn,
  initiateAccountDeletionFn
} from './requests';
