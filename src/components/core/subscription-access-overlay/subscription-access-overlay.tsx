import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import { SubscriptionAccessContent } from '@/components/core/subscription-access-overlay/subscription-access-content';
import type { SubscriptionBlockerReason } from '@/utils/common/subscription-access';

interface SubscriptionAccessOverlayProps {
  reason: SubscriptionBlockerReason;
}

export function SubscriptionAccessOverlay(
  props: SubscriptionAccessOverlayProps
) {
  return (
    <BlockingOverlayShell>
      <SubscriptionAccessContent reason={props.reason} />
    </BlockingOverlayShell>
  );
}
