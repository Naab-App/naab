import { hooks } from './hooks';
import { allergiesKeys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './cache-utils';
export * from './types';

export const allergies = {
  hooks,
  keys: allergiesKeys,
  queryOptions,
  functions
};

export { allergiesKeys } from './keys';
export {
  allergiesListQueryOptions,
  patientAllergiesQueryOptions
} from './query-options';
export {
  assignPatientAllergiesFn,
  createAllergyFn,
  deleteAllergyFn,
  getAllergiesFn,
  getPatientAllergiesFn,
  removePatientAllergyFn,
  updateAllergyFn
} from './requests';
