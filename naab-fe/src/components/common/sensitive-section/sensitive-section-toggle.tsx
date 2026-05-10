import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';

interface SensitiveSectionToggleProps {
  className?: string;
  hideNumbers: HideNumbersState;
}

export function SensitiveSectionToggle(props: SensitiveSectionToggleProps) {
  const { t } = useTranslation();

  if (!props.hideNumbers.hideByDefault) {
    return null;
  }

  return (
    <IconButton
      variant="ghost"
      size="equal"
      className="h-9"
      onClick={props.hideNumbers.toggle}
      icon={props.hideNumbers.isHidden ? EyeIcon : EyeSlashIcon}
      iconProps={{
        className: 'size-4.5 text-text-tertiary',
        weight: 'duotone'
      }}
      tooltip={
        props.hideNumbers.isHidden
          ? t('common.tooltips.showNumbers')
          : t('common.tooltips.hideNumbers')
      }
    />
  );
}
