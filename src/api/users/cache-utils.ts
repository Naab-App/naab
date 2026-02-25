import type { QueryClient } from '@tanstack/react-query';
import { auth } from '../auth/index';
import { usersKeys } from './keys';
import type { AccountInfoResponse, UpdateUserRequest } from './types';

interface SessionData {
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      image: string | null;
      emailVerified: boolean;
      createdAt: string;
      updatedAt: string;
    };
    session: unknown;
  } | null;
  error: unknown;
}

export interface UserOptimisticContext {
  previousAccountInfo: AccountInfoResponse | undefined;
  previousSession: SessionData | undefined;
}

export async function onMutateUserAction(
  queryClient: QueryClient
): Promise<UserOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: usersKeys.accountInfo });

  const previousAccountInfo = queryClient.getQueryData<AccountInfoResponse>(
    usersKeys.accountInfo
  );

  return { previousAccountInfo, previousSession: undefined };
}

export async function onMutateUpdateUser(
  queryClient: QueryClient,
  updates: UpdateUserRequest | undefined
): Promise<UserOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: usersKeys.accountInfo });
  await queryClient.cancelQueries({ queryKey: auth.keys.getSession });

  const previousAccountInfo = queryClient.getQueryData<AccountInfoResponse>(
    usersKeys.accountInfo
  );
  const previousSession = queryClient.getQueryData<SessionData>(
    auth.keys.getSession
  );

  if (previousAccountInfo && updates) {
    queryClient.setQueryData<AccountInfoResponse>(usersKeys.accountInfo, {
      ...previousAccountInfo,
      user: {
        ...previousAccountInfo.user,
        ...(updates.name !== undefined && { name: updates.name }),
        ...(updates.image !== undefined && {
          image: updates.image ?? undefined
        })
      }
    });
  }

  if (previousSession?.data?.user && updates?.name !== undefined) {
    queryClient.setQueryData<SessionData>(auth.keys.getSession, {
      ...previousSession,
      data: {
        ...previousSession.data,
        user: {
          ...previousSession.data.user,
          name: updates.name
        }
      }
    });
  }

  return { previousAccountInfo, previousSession };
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
  if (context?.previousSession) {
    queryClient.setQueryData(auth.keys.getSession, context.previousSession);
  }
}

export function onSettledUser(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
  queryClient.invalidateQueries({ queryKey: usersKeys.all });
}
