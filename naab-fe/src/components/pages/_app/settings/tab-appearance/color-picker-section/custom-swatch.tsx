import { CheckIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import {
  SwatchFrame,
  swatchButtonMotionClassName
} from '@/components/pages/_app/settings/tab-appearance/color-picker-section/swatch-frame';
import { Button } from '@/components/ui/button';
import type {
  ColorPickerSectionHook,
  VisibleCustomColor
} from '@/hooks/pages/_app/settings/color-picker-section';
import { useCustomSwatch } from '@/hooks/pages/_app/settings/tab-appearance/custom-swatch';
import { cn } from '@/utils/common/cn';

interface CustomSwatchProps {
  customColor: VisibleCustomColor;
  isSelected: boolean;
  colorPickerSection: ColorPickerSectionHook;
}

export function CustomSwatch(props: CustomSwatchProps) {
  const customSwatch = useCustomSwatch(props);

  return (
    <SwatchFrame
      className="group"
      selectionColor={props.customColor.color}
      ref={customSwatch.registerAnchor}
    >
      <Button
        type="button"
        variant="ghost"
        size="equal"
        roundness="full"
        onClick={customSwatch.handleClick}
        className={cn(
          swatchButtonMotionClassName,
          !customSwatch.isStarred &&
            cn(
              'border-2 border-dashed',
              customSwatch.customSwatchForeground === '#ffffff'
                ? 'border-white/50'
                : 'border-black/20'
            )
        )}
        style={{
          backgroundColor: props.customColor.color
        }}
      >
        {props.isSelected ? (
          <CheckIcon
            className="size-4"
            weight="bold"
            style={{ color: customSwatch.customSwatchForeground }}
          />
        ) : (
          customSwatch.isStarred && (
            <PencilSimpleIcon
              className="size-3.5 opacity-0 group-hover:opacity-70 transition-opacity"
              weight="bold"
              style={{ color: customSwatch.customSwatchForeground }}
            />
          )
        )}
      </Button>
    </SwatchFrame>
  );
}
