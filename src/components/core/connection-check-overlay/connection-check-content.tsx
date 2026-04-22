import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { ConnectionCheckIcon } from '@/components/core/connection-check-overlay/connection-check-icon';

export function ConnectionCheckContent() {
  const { t } = useTranslation();
  const translationKey = 'common.offline' as const;

  return (
    <BlockingOverlayCard>
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <ConnectionCheckIcon />
        <h2 className="text-xl font-semibold text-text-primary">
          {t(`${translationKey}.title`)}
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-text-secondary text-center">
          {t(`${translationKey}.description`)}
        </p>
      </div>
    </BlockingOverlayCard>
  );
}
