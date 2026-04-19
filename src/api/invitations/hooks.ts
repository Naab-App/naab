import { useQueryClient } from '@tanstack/react-query';
import { clinicSetup } from '@/api/clinic-setup';
import { keys } from './keys';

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
