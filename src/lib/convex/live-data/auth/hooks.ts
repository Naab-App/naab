import { useQuery } from '@/lib/convex/live-state';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AuthQueryOptions,
  ListAccountsResponse,
  SessionResponse
} from '../common/api-types';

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
