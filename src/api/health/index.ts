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
export { getHealthFn, getDetailedHealthFn } from './requests';
export {
  healthQueryOptions,
  detailedHealthQueryOptions
} from './query-options';
