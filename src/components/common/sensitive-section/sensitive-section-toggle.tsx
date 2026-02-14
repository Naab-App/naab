import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import type { HideNumbersState } from '@/components/common/sensitive-section/sensitive-section.types';
import { Button } from '@/components/ui/button';

interface SensitiveSectionToggleProps {
  className?: string;
  hideNumbers: HideNumbersState;
}

export function SensitiveSectionToggle(props: SensitiveSectionToggleProps) {
  if (!props.hideNumbers.hideByDefault) {
    return null;
  }

  return (
    <Button
      variant="ghost"
      size="equal"
      className="h-9"
      onClick={props.hideNumbers.toggle}
      prefixIcon={props.hideNumbers.isHidden ? EyeIcon : EyeSlashIcon}
      prefixIconProps={{
        className: 'size-4.5 text-text-tertiary',
        weight: 'duotone'
      }}
    />
  );
}
