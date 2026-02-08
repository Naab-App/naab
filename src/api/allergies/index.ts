import { hooks } from './hooks';
import { allergiesKeys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export * from './cache-utils';

export const allergies = {
  hooks,
  keys: allergiesKeys,
  queryOptions,
  functions,
};

export { allergiesKeys } from './keys';
export {
  getAllergiesFn,
  createAllergyFn,
  updateAllergyFn,
  deleteAllergyFn,
  getPatientAllergiesFn,
  assignPatientAllergiesFn,
  removePatientAllergyFn,
} from './requests';
export { allergiesListQueryOptions, patientAllergiesQueryOptions } from './query-options';
