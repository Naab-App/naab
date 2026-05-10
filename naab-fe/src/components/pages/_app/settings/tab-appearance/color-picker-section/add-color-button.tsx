import { PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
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
import { cn } from '@/utils/common/cn';

interface AddColorButtonProps {
  colorPickerSection: ColorPickerSectionHook;
}

export function AddColorButton(props: AddColorButtonProps) {
  const { t } = useTranslation();
  const { colorPickerSection } = props;

  return (
    <Tooltip
      open={colorPickerSection.isCustomColorLimitReached ? undefined : false}
    >
      <TooltipTrigger
        render={
          <div
            ref={(element) => {
              colorPickerSection.registerAnchorElement('add-new', element);
            }}
          />
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="equal"
          roundness="full"
          onClick={colorPickerSection.handleAddNewClick}
          className={cn(
            swatchButtonMotionClassName,
            'border-2 border-dashed',
            colorPickerSection.isCustomColorLimitReached
              ? 'border-border-default text-text-tertiary opacity-60 cursor-not-allowed'
              : cn(
                  'border-border-default hover:border-text-secondary',
                  swatchSelectionRingTransitionClassName
                )
          )}
        >
          <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" variant="error">
        {t('settings.appearance.systemColor.maxColorsReached', {
          count: colorPickerSection.maxCustomColors
        })}
      </TooltipContent>
    </Tooltip>
  );
}
