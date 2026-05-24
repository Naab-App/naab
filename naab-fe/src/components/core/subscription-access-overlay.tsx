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

export function SubscriptionAccessOverlay() {
  const { t } = useTranslation();
  const subscription = useSubscription();
  const session = useSession();
  const hideForSuperAdmin =
    session.data?.user.isSuperAdmin === true && !session.isLoading;
  const shouldShowOverlay =
    !hideForSuperAdmin && isSubscriptionAccessBlocking(subscription);
  const stateKey =
    subscription.isTrialing && subscription.isTrialExpired
      ? 'trialExpired'
      : 'subscriptionRequired';
  const Icon = stateKey === 'trialExpired' ? WarningCircleIcon : CreditCardIcon;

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
                {t(`common.subscriptionAccessOverlay.${stateKey}.title`)}
              </h2>
              <p className="mt-3 max-w-xs text-center text-sm leading-relaxed text-text-secondary">
                {t(`common.subscriptionAccessOverlay.${stateKey}.description`)}
              </p>
            </div>
          </BlockingOverlayCard>
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}
