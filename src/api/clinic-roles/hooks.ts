import { GC_TIME, STALE_TIME } from '@/api/common/constants';
import type { UseQueryOptions } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { keys } from './keys';
import { functions } from './requests';
import type { ClinicRole } from './types';

export const hooks = {
  /**
   * List all roles available in the given clinic (system roles + any
   * clinic-specific custom roles).
   */
  useListForClinic: (
    clinicId: string | null | undefined,
    options?: Omit<
      UseQueryOptions<ClinicRole[], Error>,
      'queryKey' | 'queryFn' | 'enabled'
    > & { enabled?: boolean }
  ) =>
    useQuery({
      queryKey: keys.listForClinic(clinicId),
      queryFn: () => functions.listForClinic(clinicId as string),
      enabled: Boolean(clinicId) && (options?.enabled ?? true),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      ...options
    })
};
