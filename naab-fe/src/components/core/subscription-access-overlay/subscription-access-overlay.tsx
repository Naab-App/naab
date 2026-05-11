import { useSession } from '@/lib/convex/data/auth';
import { CreditCardIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import {
  isSubscriptionAccessBlocking,
  useSubscription
} from '@/hooks/common/subscription';
import { useSubscriptionEndedOverlayPreviewStore } from '@/stores/subscription-ended-overlay-preview';

function getOverlayState(subscription: ReturnType<typeof useSubscription>) {
  if (subscription.isTrialing && subscription.isTrialExpired) {
    return 'trialExpired';
  }

  return 'subscriptionRequired';
}

export function SubscriptionAccessOverlay() {
  const { t } = useTranslation();
  const subscription = useSubscription();
  const session = useSession();
  const previewEnded = useSubscriptionEndedOverlayPreviewStore(
    (s) => s.previewSubscriptionEndedOverlay
  );
  const superAdminPreviewBlocksOtherStates =
    session.data?.user.isSuperAdmin === true &&
    previewEnded &&
    !session.isLoading;
  const isSuperAdmin =
    session.data?.user.isSuperAdmin === true && !session.isLoading;
  const shouldShowOverlay =
    !isSuperAdmin &&
    !superAdminPreviewBlocksOtherStates &&
    isSubscriptionAccessBlocking(subscription);

  const state = getOverlayState(subscription);
  const Icon = state === 'trialExpired' ? WarningCircleIcon : CreditCardIcon;

  return (
    <AnimatePresence>
      {shouldShowOverlay && (
        <BlockingOverlayShell>
          <BlockingOverlayCard>
            <div className="flex flex-col items-center px-8 py-10 text-center">
              <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-destructive/10 ring-4 ring-destructive/10">
                <Icon className="size-10 text-destructive" weight="duotone" />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">
                {t(`common.subscriptionAccessOverlay.${state}.title`)}
              </h2>
              <p className="mt-3 max-w-xs text-center text-sm leading-relaxed text-text-secondary">
                {t(`common.subscriptionAccessOverlay.${state}.description`)}
              </p>
            </div>
          </BlockingOverlayCard>
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}
