import { useQuery } from '@tanstack/react-query';

import { permissionsKeys } from './keys';
import { getMyPermissionsFn } from './requests';
import type { PermissionsQueryOptions } from './types';

const STALE_TIME = 1000 * 60 * 5;

export const permissions = {
  useGetMyPermissions: (
    options?: PermissionsQueryOptions<Awaited<ReturnType<typeof getMyPermissionsFn>>>
  ) => {
    return useQuery({
      queryKey: permissionsKeys.my(),
      queryFn: getMyPermissionsFn,
      staleTime: STALE_TIME,
      ...options
    });
  }
};
