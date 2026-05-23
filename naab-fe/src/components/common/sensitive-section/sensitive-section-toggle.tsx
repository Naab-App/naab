import type { SensitiveNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { isSensitiveNumbersEnabled } from '@/components/common/sensitive-section/sensitive-section-utils';
import { IconButton } from '@/components/ui/icon-button';

interface SensitiveSectionToggleProps {
  className?: string;
  sensitiveNumbers: SensitiveNumbersState;
}

export function SensitiveSectionToggle(props: SensitiveSectionToggleProps) {
  const { t } = useTranslation();

  if (!isSensitiveNumbersEnabled(props.sensitiveNumbers)) {
    return null;
  }

  return (
    <IconButton
      variant="ghost"
      size="equal"
      className="h-9"
      onClick={props.sensitiveNumbers.toggle}
      icon={props.sensitiveNumbers.isHidden ? EyeIcon : EyeSlashIcon}
      iconProps={{
        className: 'size-4.5 text-text-tertiary',
        weight: 'duotone'
      }}
      tooltip={
        props.sensitiveNumbers.isHidden
          ? t('common.tooltips.showNumbers')
          : t('common.tooltips.hideNumbers')
      }
    />
  );
}
