import type { UseQueryResult } from '@tanstack/react-query';
import type { CurrentUser } from '@/lib/convex/data/auth/types';

export type BackendVersionStatus =
  | 'waiting-for-user'
  | 'loading'
  | 'error'
  | 'ready'
  | 'missing';

interface ResolveBackendVersionStatusOptions {
  currentUser: CurrentUser | null | undefined;
  backendVersionQuery: Pick<
    UseQueryResult<{ version?: string | null }>,
    'isPending' | 'isError' | 'data'
  >;
}

export function resolveBackendVersionStatus(
  options: ResolveBackendVersionStatusOptions
): BackendVersionStatus {
  if (!options.currentUser) {
    return 'waiting-for-user';
  }
  if (options.backendVersionQuery.isPending) {
    return 'loading';
  }
  if (options.backendVersionQuery.isError) {
    return 'error';
  }
  if (options.backendVersionQuery.data?.version) {
    return 'ready';
  }

  return 'missing';
}

export function resolveHasPasswordAccount(
  listAccounts:
    | Array<{ providerId: string }>
    | null
    | undefined
): boolean {
  if (!listAccounts) {
    return true;
  }

  return listAccounts.some(
    (account) =>
      account.providerId === 'password' || account.providerId === 'credential'
  );
}
