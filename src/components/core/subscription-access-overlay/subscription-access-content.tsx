import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { SubscriptionAccessIcon } from '@/components/core/subscription-access-overlay/subscription-access-icon';
import { Button } from '@/components/ui/button';
import type { SubscriptionBlockerReason } from '@/utils/common/subscription-access';
import { openWhatsApp } from '@/utils/common/whatsapp';

interface SubscriptionAccessContentProps {
  reason: SubscriptionBlockerReason;
}

export function SubscriptionAccessContent(
  props: SubscriptionAccessContentProps
) {
  const { t } = useTranslation();
  const translationKey =
    props.reason === 'trial-expired'
      ? 'subscriptionAccessOverlay.trialExpired'
      : 'subscriptionAccessOverlay.subscriptionRequired';

  return (
    <BlockingOverlayCard className="max-w-lg">
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <SubscriptionAccessIcon reason={props.reason} />
        <h2 className="text-xl font-semibold text-text-primary">
          {t(`${translationKey}.title`)}
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-center text-text-secondary">
          {t(`${translationKey}.description`)}
        </p>
        <div className="mt-8 flex w-full flex-col gap-2">
          <Button
            variant="primary"
            size="xl"
            layout="full"
            className="text-md"
            onClick={openWhatsApp}
          >
            {t('subscriptionAccessOverlay.subscribeNow')}
          </Button>
          <Button
            variant="link"
            size="lg"
            className="mx-auto text-text-secondary"
            onClick={openWhatsApp}
          >
            {t('subscriptionAccessOverlay.contact')}
          </Button>
        </div>
      </div>
    </BlockingOverlayCard>
  );
}
