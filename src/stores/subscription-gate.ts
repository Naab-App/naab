import { create } from 'zustand';
import type { SubscriptionBlockerReason } from '@/utils/common/subscription-access';

interface SubscriptionGateState {
  blockedOrganizationId: string | null;
  reason: SubscriptionBlockerReason | null;
  setBlock: (payload: {
    organizationId: string;
    reason: SubscriptionBlockerReason;
  }) => void;
  clearBlock: () => void;
}

export const useSubscriptionGateStore = create<SubscriptionGateState>()(
  (set) => ({
    blockedOrganizationId: null,
    reason: null,
    setBlock: ({ organizationId, reason }) =>
      set((state) =>
        state.blockedOrganizationId === organizationId &&
        state.reason === reason
          ? state
          : {
              blockedOrganizationId: organizationId,
              reason
            }
      ),
    clearBlock: () =>
      set((state) =>
        state.blockedOrganizationId === null && state.reason === null
          ? state
          : {
              blockedOrganizationId: null,
              reason: null
            }
      )
  })
);
