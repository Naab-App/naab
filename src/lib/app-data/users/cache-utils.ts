import type { QueryClient } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { usersKeys } from './keys';

export function onSettledUser(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
  void queryClient.invalidateQueries({ queryKey: usersKeys.all });
}
