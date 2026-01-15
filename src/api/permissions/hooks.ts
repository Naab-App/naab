import { useQuery } from '@tanstack/react-query';

import { permissionsKeys } from './keys';
import { getMyPermissionsFn } from './requests';
import type { PermissionsQueryOptions } from './types';

export const permissions = {
  useGetMyPermissions: (
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof getMyPermissionsFn>>
    >
  ) => {
    return useQuery({
      queryKey: permissionsKeys.my(),
      queryFn: getMyPermissionsFn,
      ...options
    });
  }
};
