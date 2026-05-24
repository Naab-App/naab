import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';

interface SensitiveSectionToggleProps {
  hideNumbers: HideNumbersState;
}

export function SensitiveSectionToggle(props: SensitiveSectionToggleProps) {
  const { t } = useTranslation();
  const { hideByDefault, isHidden, toggle } = props.hideNumbers;

  if (!hideByDefault) {
    return null;
  }

  return (
    <IconButton
      variant="ghost"
      size="equal"
      onClick={toggle}
      icon={isHidden ? EyeIcon : EyeSlashIcon}
      iconProps={{
        className: 'size-4.5 text-text-tertiary',
        weight: 'duotone'
      }}
      tooltip={t(
        isHidden ? 'common.tooltips.showNumbers' : 'common.tooltips.hideNumbers'
      )}
    />
  );
}
