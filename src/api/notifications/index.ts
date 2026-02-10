import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './cache-utils';
export * from './types';

export const notifications = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { notificationsKeys } from './keys';
export { notificationsListQueryOptions } from './query-options';
export {
  getNotificationsFn,
  markAllAsReadFn,
  markAsReadFn
} from './requests';
