import { refetchNotifications } from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export const notifications = {
  cacheUtils: { refetchNotifications },
  hooks,
  keys,
  queryOptions,
  functions
};
