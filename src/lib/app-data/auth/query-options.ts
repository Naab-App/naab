import { queryOptions as tanstackQueryOptions } from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  session: () =>
    tanstackQueryOptions({
      queryKey: keys.session,
      queryFn: functions.getSession,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.LONG
    }),
  listAccounts: () =>
    tanstackQueryOptions({
      queryKey: keys.listAccounts,
      queryFn: functions.listAccounts,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.LONG
    })
};

export const sessionQueryOptions = queryOptions.session;
export const listAccountsQueryOptions = queryOptions.listAccounts;
