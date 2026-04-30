import { AnimatePresence } from 'motion/react';
import { SubscriptionAccessOverlay } from '@/components/core/subscription-access-overlay/subscription-access-overlay';
import { useSubscriptionGate } from '@/hooks/core/use-subscription-gate';
import { useConnectionStore } from '@/stores/connection';
import { useSubscriptionGateStore } from '@/stores/subscription-gate';

export function SubscriptionGateOverlay() {
  useSubscriptionGate();

  const connectionIssue = useConnectionStore((state) => state.issue);
  const reason = useSubscriptionGateStore((state) => state.reason);

  return (
    <AnimatePresence>
      {connectionIssue === null && reason && (
        <SubscriptionAccessOverlay reason={reason} />
      )}
    </AnimatePresence>
  );
}
