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
  getOwnedClinicsFn,
  getEligibleOwnersFn,
  initiateAccountDeletionFn
} from './requests';
export {
  ownedClinicsQueryOptions,
  eligibleOwnersQueryOptions
} from './query-options';
