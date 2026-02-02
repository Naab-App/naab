import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export type { PatientOptimisticContext } from './cache-utils';

export const patients = {
  hooks,
  keys,
  queryOptions,
  functions,
  cacheUtils
};
