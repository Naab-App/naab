import { CheckIcon, QuestionIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

interface PricingFeatureProps {
  pricingFeature: {
    textKey: string;
    hasTooltip?: boolean;
    compact?: boolean;
  };
}

export function PricingFeature(props: PricingFeatureProps) {
  const { t } = useTranslation();
  const { pricingFeature } = props;
  const compact = pricingFeature.compact ?? false;

  return (
    <li
      className={cn(
        'flex items-start gap-2 text-text-secondary',
        compact ? 'text-sm gap-2' : 'text-base gap-3'
      )}
    >
      <CheckIcon
        weight="bold"
        className={cn(
          'text-text-primary shrink-0',
          compact ? 'size-3.5 mt-0.5' : 'size-4 mt-1'
        )}
      />
      <div className="flex items-center gap-1.5">
        <span>{t(pricingFeature.textKey)}</span>
        {pricingFeature.hasTooltip && (
          <QuestionIcon
            weight="duotone"
            className={cn(
              'text-text-tertiary',
              compact ? 'size-3' : 'size-3.5'
            )}
          />
        )}
      </div>
    </li>
  );
}
