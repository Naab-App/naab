import type { QueryClient } from '@tanstack/react-query';

import { auth } from '../auth';
import { usersKeys } from './keys';
import type { AccountInfoResponse } from './types';

export interface UserOptimisticContext {
  previousAccountInfo: AccountInfoResponse | undefined;
}

export async function onMutateUserAction(
  queryClient: QueryClient
): Promise<UserOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: usersKeys.accountInfo });

  const previousAccountInfo = queryClient.getQueryData<AccountInfoResponse>(
    usersKeys.accountInfo
  );

  return { previousAccountInfo };
}

export function onErrorUser(
  queryClient: QueryClient,
  context: UserOptimisticContext | undefined
): void {
  if (context?.previousAccountInfo) {
    queryClient.setQueryData(
      usersKeys.accountInfo,
      context.previousAccountInfo
    );
  }
}

export function onSettledUser(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
  queryClient.invalidateQueries({ queryKey: usersKeys.all });
}
