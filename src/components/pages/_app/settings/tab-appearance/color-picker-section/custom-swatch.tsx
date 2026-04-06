import { CheckIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import {
  SwatchFrame,
  swatchButtonMotionClassName
} from '@/components/pages/_app/settings/tab-appearance/color-picker-section/swatch-frame';
import type {
  ColorPickerSectionHook,
  VisibleCustomColor
} from '@/hooks/pages/_app/settings/color-picker-section';
import { getContrastForeground } from '@/utils/common/apply-preferences';
import { cn } from '@/utils/common/cn';

interface CustomSwatchProps {
  customColor: VisibleCustomColor;
  isSelected: boolean;
  colorPickerSection: ColorPickerSectionHook;
}

export function CustomSwatch(props: CustomSwatchProps) {
  const isStarred = props.customColor.source === 'starred';
  const customSwatchForeground = getContrastForeground(props.customColor.color);

  return (
    <SwatchFrame
      className="group"
      selectionColor={props.customColor.color}
      ref={(element) => {
        props.colorPickerSection.registerAnchorElement(
          props.customColor.anchorKey,
          element
        );
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="equal"
        roundness="full"
        onClick={(event) => {
          props.colorPickerSection.handleCustomColorClick(
            props.customColor,
            event
          );
        }}
        className={cn(
          swatchButtonMotionClassName,
          !isStarred &&
            cn(
              'border-2 border-dashed',
              customSwatchForeground === '#ffffff'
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
            style={{ color: customSwatchForeground }}
          />
        ) : (
          isStarred && (
            <PencilSimpleIcon
              className="size-3.5 opacity-0 group-hover:opacity-70 transition-opacity"
              weight="bold"
              style={{ color: customSwatchForeground }}
            />
          )
        )}
      </Button>
    </SwatchFrame>
  );
}
