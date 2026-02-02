import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';

export const treatmentPlans = {
  hooks,
  keys,
  queryOptions,
  functions,
  cacheUtils
};
