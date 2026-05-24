import { StarIcon } from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverAnchor,
  PopoverContent
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { ColorPickerSectionHook } from '@/hooks/pages/_app/settings/color-picker-section';
import { useColorPickerPopover } from '@/hooks/pages/_app/settings/tab-appearance/color-picker-popover';
import { cn } from '@/utils/common/cn';

interface ColorPickerPopoverProps {
  colorPickerSection: ColorPickerSectionHook;
}

export function ColorPickerPopover(props: ColorPickerPopoverProps) {
  const colorPickerPopover = useColorPickerPopover(props);

  return (
    <Popover
      open={colorPickerPopover.colorPickerSection.isOpen}
      onOpenChange={colorPickerPopover.colorPickerSection.handleOpenChange}
    >
      <PopoverAnchor
        className="absolute top-0 h-8 w-0 pointer-events-none transition-[left] duration-300 ease-out"
        style={{
          left: colorPickerPopover.colorPickerSection.anchorPosition.left
        }}
      />
      <PopoverContent className="w-72 p-0" align="center">
        <div className="flex flex-col">
          <div
            className="p-3"
            onPointerDownCapture={
              colorPickerPopover.colorPickerSection
                .handleColorPickerInteractionStart
            }
            data-vaul-no-drag
          >
            <HexColorPicker
              color={colorPickerPopover.colorPickerSection.localColor}
              onChange={colorPickerPopover.colorPickerSection.handleColorChange}
              className="w-full!"
            />
          </div>
          <div className="flex items-center gap-x-3 px-3 pb-3">
            <div className="flex items-center gap-x-2">
              <div
                className="size-10 rounded-lg border border-border-default shrink-0 shadow-sm transition-colors duration-300"
                style={colorPickerPopover.previewStyle}
              />
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="equal"
                      onClick={
                        colorPickerPopover.colorPickerSection
                          .handleForegroundOverrideToggle
                      }
                      className={cn(
                        'size-10 transition-all duration-200 hover:scale-105 shrink-0',
                        colorPickerPopover.colorPickerSection
                          .foregroundOverride !== 'auto' &&
                          'border-primary bg-primary-light'
                      )}
                    >
                      <div
                        className={cn(
                          'size-5 rounded-md border border-border-default shadow-sm',
                          colorPickerPopover.colorPickerSection
                            .foregroundOverride === 'dark' &&
                            'border-white/40',
                          colorPickerPopover.colorPickerSection
                            .foregroundOverride === 'light' &&
                            'border-black/15'
                        )}
                        style={colorPickerPopover.toggleSwatchStyle}
                      />
                    </Button>
                  }
                />
                <TooltipContent side="top">
                  {colorPickerPopover.foregroundOverrideTooltip}
                </TooltipContent>
              </Tooltip>
              <Button
                type="button"
                variant="outline"
                size="equal"
                onClick={colorPickerPopover.colorPickerSection.handleStarClick}
                className={cn(
                  'size-10 transition-all duration-200 hover:scale-105 shrink-0',
                  (colorPickerPopover.colorPickerSection.isCurrentColorStarred ||
                    colorPickerPopover.colorPickerSection.editingStarredColor) &&
                    'border-amber-400 bg-amber-50'
                )}
              >
                <StarIcon
                  className={cn(
                    'size-5 transition-colors',
                    colorPickerPopover.colorPickerSection.isCurrentColorStarred ||
                      colorPickerPopover.colorPickerSection.editingStarredColor
                      ? 'text-amber-500'
                      : 'text-text-tertiary'
                  )}
                  weight={
                    colorPickerPopover.colorPickerSection.isCurrentColorStarred ||
                    colorPickerPopover.colorPickerSection.editingStarredColor
                      ? 'fill'
                      : 'regular'
                  }
                />
              </Button>
            </div>
            <div className="flex-1 flex items-center h-10 bg-background-base border border-border-default rounded-lg transition-colors focus-within:border-primary overflow-hidden">
              <HexColorInput
                color={colorPickerPopover.colorPickerSection.localColor}
                onChange={colorPickerPopover.colorPickerSection.handleColorChange}
                prefixed
                className="flex-1 h-full px-3 font-mono text-sm uppercase w-full bg-transparent outline-none text-text-primary"
              />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
