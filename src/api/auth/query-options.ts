import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  session: () =>
    tanstackQueryOptions({
      queryKey: keys.session,
      queryFn: functions.getSession,
      staleTime: STALE_TIME.STATIC,
      gcTime: GC_TIME.LONG
    }),
  listAccounts: () =>
    tanstackQueryOptions({
      queryKey: keys.listAccounts,
      queryFn: functions.listAccounts,
      staleTime: STALE_TIME.STATIC,
      gcTime: GC_TIME.LONG
    })
};

export const sessionQueryOptions = queryOptions.session;
export const listAccountsQueryOptions = queryOptions.listAccounts;
