import { clinicSetup } from '@/lib/app-data/clinic-setup';
import { GC_TIME, STALE_TIME } from '@/lib/app-data/common/constants';
import type { UseQueryOptions } from '@/lib/react-query-compat';
import {
  useMutation,
  useQuery,
  useQueryClient
} from '@/lib/react-query-compat';
import { keys } from './keys';
import { functions } from './requests';
import type { PendingInvitationItem } from './types';

/**
 * After any invitation mutation completes we want both the clinic selection
 * list (which now shows/hides the invited clinic) and the pending-invites
 * query itself to refresh.
 */
function useInvitationInvalidation() {
  const queryClient = useQueryClient();

  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.listMine() }),
      queryClient.invalidateQueries({ queryKey: clinicSetup.keys.list() }),
      queryClient.invalidateQueries({ queryKey: clinicSetup.keys.active() })
    ]);
  };
}

export const hooks = {
  /**
   * Pending clinic invitations for the signed-in user. Drives the pending
   * row in the select-clinic page.
   */
  useListMine: (
    options?: Omit<
      UseQueryOptions<PendingInvitationItem[], Error>,
      'queryKey' | 'queryFn'
    >
  ) =>
    useQuery({
      queryKey: keys.listMine(),
      queryFn: functions.listMine,
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.SHORT,
      ...options
    }),
  useAccept: () => {
    const invitationInvalidation = useInvitationInvalidation();

    return useMutation({
      mutationKey: keys.accept(),
      mutationFn: functions.accept,
      onSuccess: async () => {
        await invitationInvalidation();
      }
    });
  },
  useReject: () => {
    const invitationInvalidation = useInvitationInvalidation();

    return useMutation({
      mutationKey: keys.reject(),
      mutationFn: functions.reject,
      onSuccess: async () => {
        await invitationInvalidation();
      }
    });
  }
};
