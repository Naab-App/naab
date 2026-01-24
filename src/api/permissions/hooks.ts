import { useQuery } from '@tanstack/react-query';

import { permissionsKeys } from './keys';
import { getMyPermissionsFn } from './requests';
import type { PermissionsQueryOptions } from './types';

export const permissions = {
  useGetMyPermissions: (
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof getMyPermissionsFn>>
    >,
    params?: { organizationId?: string | null; userId?: string | null }
  ) => {
    return useQuery({
      queryKey: permissionsKeys.my({
        organizationId: params?.organizationId,
        userId: params?.userId
      }),
      queryFn: getMyPermissionsFn,
      ...options
    });
  }
};
