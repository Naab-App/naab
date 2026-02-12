import { CheckIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface PresetSwatchProps {
  color: string;
  label: string;
  isSelected: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export function PresetSwatch(props: PresetSwatchProps) {
  const swatchForeground = getContrastForeground(props.color);
  return (
    <Button
      type="button"
      variant="ghost"
      size="equal"
      roundness="full"
      onClick={props.onClick}
      className={cn(
        'size-8 p-0 transition-all duration-200 hover:scale-110',
        props.isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
      )}
      style={{
        backgroundColor: props.color,
        ['--tw-ring-color' as string]: props.color
      }}
      title={props.label}
    >
      {props.isSelected && (
        <CheckIcon
          className="size-4"
          weight="bold"
          style={{ color: swatchForeground }}
        />
      )}
    </Button>
  );
}
