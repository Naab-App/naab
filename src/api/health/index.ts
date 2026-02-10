import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';

export const health = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { healthKeys } from './keys';
export {
  detailedHealthQueryOptions,
  healthQueryOptions
} from './query-options';
export { getDetailedHealthFn, getHealthFn } from './requests';
