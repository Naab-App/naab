import { PlusIcon } from '@phosphor-icons/react';
import {
  swatchButtonMotionClassName,
  swatchSelectionRingTransitionClassName
} from '@/components/pages/_app/settings/tab-appearance/color-picker-section/swatch-frame';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { ColorPickerSectionHook } from '@/hooks/pages/_app/settings/color-picker-section';
import { useAddColorButton } from '@/hooks/pages/_app/settings/tab-appearance/add-color-button';
import { cn } from '@/utils/common/cn';

interface AddColorButtonProps {
  colorPickerSection: ColorPickerSectionHook;
}

const addColorAnchorClassName =
  'relative flex items-center justify-center rounded-full';

export function AddColorButton(props: AddColorButtonProps) {
  const addColorButton = useAddColorButton(props);

  const addColorButtonControl = (
    <Button
      type="button"
      variant="ghost"
      size="equal"
      roundness="full"
      onClick={props.colorPickerSection.handleAddNewClick}
      className={cn(
        swatchButtonMotionClassName,
        'border-2 border-dashed border-border-default',
        props.colorPickerSection.isCustomColorLimitReached
          ? 'cursor-not-allowed text-text-tertiary opacity-60'
          : cn(
              'hover:border-text-secondary',
              swatchSelectionRingTransitionClassName
            )
      )}
    >
      <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
    </Button>
  );

  if (props.colorPickerSection.isCustomColorLimitReached) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div
              ref={addColorButton.registerAddColorAnchor}
              className={addColorAnchorClassName}
            />
          }
        >
          {addColorButtonControl}
        </TooltipTrigger>
        <TooltipContent side="top" variant="error">
          {addColorButton.t('settings.appearance.systemColor.maxColorsReached', {
            count: props.colorPickerSection.maxCustomColors
          })}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div
      ref={addColorButton.registerAddColorAnchor}
      className={addColorAnchorClassName}
    >
      {addColorButtonControl}
    </div>
  );
}
