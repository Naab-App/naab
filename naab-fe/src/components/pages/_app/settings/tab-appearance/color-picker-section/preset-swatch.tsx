import { CheckIcon } from '@phosphor-icons/react';
import {
  SwatchFrame,
  swatchButtonMotionClassName
} from '@/components/pages/_app/settings/tab-appearance/color-picker-section/swatch-frame';
import { Button } from '@/components/ui/button';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface PresetSwatchProps {
  color: string;
  isSelected: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

export function PresetSwatch(props: PresetSwatchProps) {
  const swatchForeground = getContrastForeground(props.color);

  return (
    <SwatchFrame selectionColor={props.color}>
      <Button
        type="button"
        variant="ghost"
        size="equal"
        roundness="full"
        onClick={props.onClick}
        className={swatchButtonMotionClassName}
        style={{
          backgroundColor: props.color
        }}
      >
        {props.isSelected && (
          <CheckIcon
            className="size-4"
            weight="bold"
            style={{ color: swatchForeground }}
          />
        )}
      </Button>
    </SwatchFrame>
  );
}
