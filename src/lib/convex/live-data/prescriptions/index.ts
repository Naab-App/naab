import { hooks } from './hooks';
import { keys } from './keys';
import { prescriptionsQueryOptions } from './query-options';
import { functions } from './requests';

export const prescriptions = {
  hooks,
  keys,
  queryOptions: prescriptionsQueryOptions,
  functions
};

export type { GetPrescriptionsFilters } from '../common/api-types';
