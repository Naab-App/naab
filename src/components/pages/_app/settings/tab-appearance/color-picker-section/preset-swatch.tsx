import { CheckIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import {
  SwatchFrame,
  swatchButtonMotionClassName
} from '@/components/pages/_app/settings/tab-appearance/color-picker-section/swatch-frame';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface PresetSwatchProps {
  presetSwatch: {
    color: string;
    label: string;
    isSelected: boolean;
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  };
}

export function PresetSwatch(props: PresetSwatchProps) {
  const { presetSwatch } = props;
  const swatchForeground = getContrastForeground(presetSwatch.color);

  return (
    <SwatchFrame selectionColor={presetSwatch.color}>
      <Button
        type="button"
        variant="ghost"
        size="equal"
        roundness="full"
        onClick={presetSwatch.onClick}
        className={swatchButtonMotionClassName}
        style={{
          backgroundColor: presetSwatch.color
        }}
      >
        {presetSwatch.isSelected && (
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
