import { CreditCardIcon } from '@phosphor-icons/react';
import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import {
  isSubscriptionEndedBlocking,
  useSubscription
} from '@/hooks/common/subscription';
import { useSession } from '@/lib/convex/data/auth';
import { useSubscriptionEndedOverlayPreviewStore } from '@/stores/subscription-ended-overlay-preview';

export function SubscriptionEndedOverlay() {
  const { t } = useTranslation();
  const subscription = useSubscription();
  const session = useSession();
  const previewEnabled = useSubscriptionEndedOverlayPreviewStore(
    (s) => s.previewSubscriptionEndedOverlay
  );
  const isSuperAdmin = session.data?.user.isSuperAdmin === true;
  const showSuperAdminPreview =
    isSuperAdmin && previewEnabled && !session.isLoading;
  const showRealEnded = isSubscriptionEndedBlocking(subscription);
  const shouldShowOverlay = showSuperAdminPreview || showRealEnded;

  return (
    <AnimatePresence>
      {shouldShowOverlay && (
        <BlockingOverlayShell>
          <BlockingOverlayCard>
            <div className="flex flex-col items-center px-8 py-10 text-center">
              <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-destructive/10 ring-4 ring-destructive/10">
                <CreditCardIcon
                  className="size-10 text-destructive"
                  weight="duotone"
                />
              </div>
              <h2 className="text-xl font-semibold text-text-primary">
                {t('common.subscriptionEndedOverlay.title')}
              </h2>
              <p className="mt-3 max-w-xs text-center text-sm leading-relaxed text-text-secondary">
                {t('common.subscriptionEndedOverlay.description')}
              </p>
            </div>
          </BlockingOverlayCard>
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}
