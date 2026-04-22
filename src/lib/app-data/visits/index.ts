import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { visitsQueryOptions } from './query-options';
import { functions } from './requests';

export const visits = {
  hooks,
  keys,
  queryOptions: visitsQueryOptions,
  functions,
  cacheUtils
};
