import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export type { AppointmentOptimisticContext } from './cache-utils';

export const appointments = {
  hooks,
  keys,
  queryOptions,
  functions,
  cacheUtils
};
