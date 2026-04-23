import * as cacheUtils from '../common/empty-cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export const permissions = {
  hooks,
  keys,
  queryOptions,
  functions,
  cacheUtils
};
