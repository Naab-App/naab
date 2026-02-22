import type { CSSProperties } from 'react';
import { StarIcon } from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useTranslation } from 'react-i18next';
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
import type { ForegroundOverride } from '@/utils/common/apply-preferences';
import { cn } from '@/utils/common/cn';

interface ColorPickerPopoverProps {
  colorPickerSection: ColorPickerSectionHook;
}

function getOverrideColor(override: ForegroundOverride): string | null {
  if (override === 'dark') {
    return '#000000';
  }

  if (override === 'light') {
    return '#ffffff';
  }

  return null;
}

function getPreviewStyle(
  localColor: string,
  foregroundOverride: ForegroundOverride
): CSSProperties {
  const overrideColor = getOverrideColor(foregroundOverride);
  if (!overrideColor) {
    return { backgroundColor: localColor };
  }

  return {
    background: `linear-gradient(135deg, ${localColor} 50%, ${overrideColor} 50%)`
  };
}

function getToggleSwatchStyle(
  foregroundOverride: ForegroundOverride
): CSSProperties {
  if (foregroundOverride === 'dark') {
    return { backgroundColor: '#000000' };
  }

  if (foregroundOverride === 'light') {
    return { backgroundColor: '#ffffff' };
  }

  return {
    background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.85) 50%, #ffffff 50%)'
  };
}

export function ColorPickerPopover(props: ColorPickerPopoverProps) {
  const { t } = useTranslation();
  const { colorPickerSection } = props;
  const foregroundOverrideLabel = t(
    `settings.appearance.systemColor.foregroundOverride.${colorPickerSection.foregroundOverride}`
  );
  const foregroundOverrideTooltip = t(
    'settings.appearance.systemColor.foregroundOverride.description',
    { mode: foregroundOverrideLabel }
  );

  return (
    <Popover
      open={colorPickerSection.isOpen}
      onOpenChange={colorPickerSection.handleOpenChange}
    >
      <PopoverAnchor
        className="absolute top-0 h-8 w-0 pointer-events-none transition-[left] duration-300 ease-out"
        style={{ left: colorPickerSection.anchorPosition.left }}
      />
      <PopoverContent
        className="w-72 p-0"
        align="center"
        onFocusOutside={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <div className="flex flex-col">
          <div
            className="p-3"
            onPointerDownCapture={
              colorPickerSection.handleColorPickerInteractionStart
            }
            data-vaul-no-drag
          >
            <HexColorPicker
              color={colorPickerSection.localColor}
              onChange={colorPickerSection.handleColorChange}
              className="w-full!"
            />
          </div>
          <div className="flex items-center gap-x-3 px-3 pb-3">
            <div className="flex items-center gap-x-2">
              <div
                className="size-10 rounded-lg border border-border-default shrink-0 shadow-sm transition-colors duration-300"
                style={getPreviewStyle(
                  colorPickerSection.localColor,
                  colorPickerSection.foregroundOverride
                )}
              />
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="equal"
                      onClick={
                        colorPickerSection.handleForegroundOverrideToggle
                      }
                      className={cn(
                        'size-10 transition-all duration-200 hover:scale-105 shrink-0',
                        colorPickerSection.foregroundOverride !== 'auto' &&
                          'border-primary bg-primary-light dark:bg-primary-light'
                      )}
                    >
                      <div
                        className={cn(
                          'size-5 rounded-md border border-border-default shadow-sm',
                          colorPickerSection.foregroundOverride === 'dark' &&
                            'border-white/40 dark:border-white/60',
                          colorPickerSection.foregroundOverride === 'light' &&
                            'border-black/15 dark:border-black/40'
                        )}
                        style={getToggleSwatchStyle(
                          colorPickerSection.foregroundOverride
                        )}
                      />
                    </Button>
                  }
                />
                <TooltipContent side="top">
                  {foregroundOverrideTooltip}
                </TooltipContent>
              </Tooltip>
              <Button
                type="button"
                variant="outline"
                size="equal"
                onClick={colorPickerSection.handleStarClick}
                className={cn(
                  'size-10 transition-all duration-200 hover:scale-105 shrink-0',
                  (colorPickerSection.isCurrentColorStarred ||
                    colorPickerSection.editingStarredColor) &&
                    'border-amber-400 bg-amber-50 dark:bg-amber-950/30'
                )}
              >
                <StarIcon
                  className={cn(
                    'size-5 transition-colors',
                    colorPickerSection.isCurrentColorStarred ||
                      colorPickerSection.editingStarredColor
                      ? 'text-amber-500'
                      : 'text-text-tertiary'
                  )}
                  weight={
                    colorPickerSection.isCurrentColorStarred ||
                    colorPickerSection.editingStarredColor
                      ? 'fill'
                      : 'regular'
                  }
                />
              </Button>
            </div>
            <div className="flex-1 flex items-center h-10 bg-background-base border border-border-default rounded-lg transition-colors focus-within:border-primary overflow-hidden">
              <HexColorInput
                color={colorPickerSection.localColor}
                onChange={colorPickerSection.handleColorChange}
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
