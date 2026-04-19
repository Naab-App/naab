import type { UseQueryOptions } from '@tanstack/react-query';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '@/api/common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { ClinicMemberRow } from './types';

export const hooks = {
  /**
   * List every member of the given clinic (active + pending invitees).
   * Pending rows have `status === 'pending'` and lack `acceptedAt`.
   */
  useListMembers: (
    clinicId: string | null | undefined,
    options?: Omit<
      UseQueryOptions<ClinicMemberRow[], Error>,
      'queryKey' | 'queryFn' | 'enabled'
    > & { enabled?: boolean }
  ) =>
    useQuery({
      queryKey: keys.list(clinicId),
      queryFn: () => functions.listMembers(clinicId as string),
      enabled: Boolean(clinicId) && (options?.enabled ?? true),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT,
      ...options
    }),
  /**
   * Invite an existing user (looked up by email) to the active clinic with
   * a given role. On success, invalidates the member list so the new pending
   * row renders immediately.
   */
  useInviteMember: () => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.invite(),
      mutationFn: functions.inviteMember,
      onSuccess: async (_result, variables) => {
        await queryClient.invalidateQueries({
          queryKey: keys.list(variables.clinicId)
        });
      }
    });
  },
  /**
   * Revoke a pending invitation. Invalidates the member list on success.
   */
  useCancelInvite: () => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.cancelInvite(),
      mutationFn: functions.cancelInvite,
      onSuccess: async (_result, variables) => {
        await queryClient.invalidateQueries({
          queryKey: keys.list(variables.clinicId)
        });
      }
    });
  }
};
