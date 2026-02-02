import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export * from './cache-utils';

export const notifications = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { notificationsKeys } from './keys';
export {
  getNotificationsFn,
  getUnreadCountFn,
  markAsReadFn,
  markAllAsReadFn
} from './requests';
export {
  notificationsListQueryOptions,
  notificationsUnreadCountQueryOptions
} from './query-options';
