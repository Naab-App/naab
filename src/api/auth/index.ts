import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';

export const auth = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { authClient } from './requests';
