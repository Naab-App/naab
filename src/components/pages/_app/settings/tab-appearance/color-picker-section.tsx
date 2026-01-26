import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  CheckIcon,
  PlusIcon,
  StarIcon,
  XIcon
} from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string) => void;
}

const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some((opt) => opt.value.toLowerCase() === color.toLowerCase());

const isStarredColor = (color: string, starredColors: string[]) =>
  starredColors.some((c) => c.toLowerCase() === color.toLowerCase());

const EMPTY_STARRED_COLORS: string[] = [];

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { value, onChange } = props;
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [localColor, setLocalColor] = useState(value);
  const starredColors = useUserPreferencesStore(
    (state) => state.appearance.starredColors ?? EMPTY_STARRED_COLORS
  );
  const toggleStarredColor = useUserPreferencesStore(
    (state) => state.toggleStarredColor
  );
  const isCurrentColorStarred = useMemo(
    () => isStarredColor(value, starredColors),
    [value, starredColors]
  );
  const isCustom = useMemo(
    () => !isPresetColor(value) && !isStarredColor(value, starredColors),
    [value, starredColors]
  );
  useEffect(() => {
    setLocalColor(value);
  }, [value]);
  const handleColorChange = useCallback(
    (color: string) => {
      setLocalColor(color);
      onChange(color);
    },
    [onChange]
  );
  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
  }, []);
  const handlePresetClick = useCallback(
    (color: string) => {
      setLocalColor(color);
      onChange(color);
    },
    [onChange]
  );
  const handleStarClick = useCallback(() => {
    toggleStarredColor(value);
  }, [value, toggleStarredColor]);
  const handleRemoveStarred = useCallback(
    (color: string, e: React.MouseEvent) => {
      e.stopPropagation();
      // If removing the currently selected color, reset to first preset
      if (color.toLowerCase() === value.toLowerCase()) {
        onChange(COLOR_OPTIONS[0].value);
      }
      toggleStarredColor(color);
    },
    [toggleStarredColor, value, onChange]
  );
  return (
    <AppearanceSection
      title={t('settings.appearance.systemColor.title')}
      description={t('settings.appearance.systemColor.description')}
    >
      <div className="flex items-center gap-x-2">
        {COLOR_OPTIONS.map((color) => {
          const isSelected =
            value.toLowerCase() === color.value.toLowerCase();
          return (
            <button
              key={color.value}
              type="button"
              onClick={() => handlePresetClick(color.value)}
              className={cn(
                'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
              )}
              style={{
                backgroundColor: color.value,
                ['--tw-ring-color' as string]: color.value
              }}
              title={color.label}
            >
              {isSelected && (
                <CheckIcon className="size-4 text-white" weight="bold" />
              )}
            </button>
          );
        })}
        {starredColors.map((color) => {
          const isSelected = value.toLowerCase() === color.toLowerCase();
          return (
            <div key={color} className="relative group">
              <button
                type="button"
                onClick={() => handlePresetClick(color)}
                className={cn(
                  'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                  'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                  isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
                )}
                style={{
                  backgroundColor: color,
                  ['--tw-ring-color' as string]: color
                }}
                title={t('settings.appearance.systemColor.starred')}
              >
                {isSelected ? (
                  <CheckIcon className="size-4 text-white" weight="bold" />
                ) : (
                  <StarIcon className="size-3.5 text-white/70" weight="fill" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => handleRemoveStarred(color, e)}
                className="absolute -top-1 -end-1 size-4 rounded-full bg-background-base border border-border-default flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-background-surface"
                title={t('settings.appearance.systemColor.unstar')}
              >
                <XIcon className="size-2.5 text-text-secondary" weight="bold" />
              </button>
            </div>
          );
        })}
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                isCustom
                  ? 'ring-2 ring-offset-2 ring-offset-background-base'
                  : 'border-2 border-dashed border-border-default hover:border-text-secondary'
              )}
              style={{
                backgroundColor: isCustom ? value : 'transparent',
                ['--tw-ring-color' as string]: isCustom ? value : undefined
              }}
              title={t('settings.appearance.systemColor.custom')}
            >
              {isCustom ? (
                <CheckIcon className="size-4 text-white" weight="bold" />
              ) : (
                <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="start">
            <div className="flex flex-col">
              <div className="p-3">
                <HexColorPicker
                  color={localColor}
                  onChange={handleColorChange}
                  className="w-full!"
                />
              </div>
              <div className="flex items-center gap-x-3 px-3 pb-3">
                <div
                  className="size-10 rounded-lg border border-border-default shrink-0 shadow-sm"
                  style={{ backgroundColor: localColor }}
                />
                <button
                  type="button"
                  onClick={handleStarClick}
                  className={cn(
                    'size-10 rounded-lg transition-all duration-200 flex items-center justify-center cursor-pointer shrink-0',
                    'hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                    'border border-border-default hover:border-text-secondary',
                    isCurrentColorStarred &&
                      'border-amber-400 bg-amber-50 dark:bg-amber-950/30'
                  )}
                  title={
                    isCurrentColorStarred
                      ? t('settings.appearance.systemColor.unstar')
                      : t('settings.appearance.systemColor.star')
                  }
                >
                  <StarIcon
                    className={cn(
                      'size-5 transition-colors',
                      isCurrentColorStarred ? 'text-amber-500' : 'text-text-tertiary'
                    )}
                    weight={isCurrentColorStarred ? 'fill' : 'regular'}
                  />
                </button>
                <HexColorInput
                  color={localColor}
                  onChange={handleColorChange}
                  prefixed
                  className="flex-1 h-10 px-3 font-mono text-sm uppercase bg-background-base border border-border-default rounded-lg transition-colors focus:outline-none focus:border-primary text-text-primary"
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </AppearanceSection>
  );
}
