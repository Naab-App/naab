import { useQuery } from '@/lib/react-query-compat';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AuthQueryOptions,
  ListAccountsResponse,
  SessionResponse
} from './types';

export const hooks = {
  useGetSession: (options?: AuthQueryOptions<SessionResponse>) => {
    return useQuery({
      queryKey: keys.session,
      queryFn: functions.getSession,
      ...options
    });
  },
  useListAccounts: (options?: AuthQueryOptions<ListAccountsResponse>) => {
    return useQuery({
      queryKey: keys.listAccounts,
      queryFn: functions.listAccounts,
      ...options
    });
  }
};

export const auth = hooks;
