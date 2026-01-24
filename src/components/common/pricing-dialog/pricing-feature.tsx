import { CheckIcon, QuestionIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';

interface PricingFeatureProps {
  textKey: string;
  hasTooltip?: boolean;
}

export function PricingFeature(props: PricingFeatureProps) {
  const { t } = useTranslation();
  return (
    <li className="flex items-start gap-3 text-base text-text-secondary">
      <CheckIcon
        weight="bold"
        className={cn('size-4 mt-1 text-text-primary shrink-0')}
      />
      <div className="flex items-center gap-1.5">
        <span>{t(props.textKey as never)}</span>
        {props.hasTooltip && (
          <QuestionIcon
            weight="duotone"
            className="size-3.5 text-text-tertiary"
          />
        )}
      </div>
    </li>
  );
}
