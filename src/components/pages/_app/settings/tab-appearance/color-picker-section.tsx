import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  CheckIcon,
  PencilSimpleIcon,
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

const isStarredColor = (color: string, starredColors: string[]) =>
  starredColors.some((c) => c.toLowerCase() === color.toLowerCase());

const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some((opt) => opt.value.toLowerCase() === color.toLowerCase());

const EMPTY_STARRED_COLORS: string[] = [];

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { value, onChange } = props;
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [localColor, setLocalColor] = useState(value);
  const [editingStarredColor, setEditingStarredColor] = useState<string | null>(
    null
  );
  const [tempCustomColors, setTempCustomColors] = useState<string[]>([]);

  const starredColors = useUserPreferencesStore(
    (state) => state.appearance.starredColors ?? EMPTY_STARRED_COLORS
  );
  const toggleStarredColor = useUserPreferencesStore(
    (state) => state.toggleStarredColor
  );
  const updateStarredColor = useUserPreferencesStore(
    (state) => state.updateStarredColor
  );
  const isCurrentColorStarred = useMemo(
    () => isStarredColor(localColor, starredColors),
    [localColor, starredColors]
  );

  const isTempColor = useCallback(
    (color: string) =>
      tempCustomColors.some((c) => c.toLowerCase() === color.toLowerCase()),
    [tempCustomColors]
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

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        if (!editingStarredColor) {
          const isExistingColor =
            isPresetColor(localColor) ||
            isStarredColor(localColor, starredColors) ||
            isTempColor(localColor);
          if (!isExistingColor) {
            setTempCustomColors((prev) => [...prev, localColor]);
          }
        }
        setEditingStarredColor(null);
      }
    },
    [editingStarredColor, localColor, starredColors, isTempColor]
  );

  const handlePresetClick = useCallback(
    (color: string) => {
      setLocalColor(color);
      onChange(color);
    },
    [onChange]
  );

  const handleStarredColorClick = useCallback(
    (color: string) => {
      setLocalColor(color);
      onChange(color);
      setEditingStarredColor(color);
      setIsOpen(true);
    },
    [onChange]
  );

  const handleTempColorClick = useCallback(
    (color: string) => {
      setLocalColor(color);
      onChange(color);
      setEditingStarredColor(null);
      setIsOpen(true);
    },
    [onChange]
  );

  const handleAddNewClick = useCallback(() => {
    setEditingStarredColor(null);
    const initialColor = value;
    const isExistingColor =
      isPresetColor(initialColor) ||
      isStarredColor(initialColor, starredColors) ||
      isTempColor(initialColor);
    if (!isExistingColor) {
      setTempCustomColors((prev) => [...prev, initialColor]);
    }
    setLocalColor(initialColor);
    onChange(initialColor);
    setIsOpen(true);
  }, [value, starredColors, isTempColor, onChange]);

  const handleStarClick = useCallback(() => {
    if (editingStarredColor) {
      updateStarredColor(editingStarredColor, localColor);
      setEditingStarredColor(localColor);
    } else {
      toggleStarredColor(localColor);
      setTempCustomColors((prev) =>
        prev.filter((c) => c.toLowerCase() !== localColor.toLowerCase())
      );
    }
  }, [localColor, editingStarredColor, toggleStarredColor, updateStarredColor]);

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

  const handleRemoveTempColor = useCallback(
    (color: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (color.toLowerCase() === value.toLowerCase()) {
        onChange(COLOR_OPTIONS[0].value);
      }
      setTempCustomColors((prev) =>
        prev.filter((c) => c.toLowerCase() !== color.toLowerCase())
      );
    },
    [onChange, value]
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
                onClick={() => handleStarredColorClick(color)}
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
                  <PencilSimpleIcon className="size-3.5 text-white/0 group-hover:text-white/70 transition-colors" weight="bold" />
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
        {tempCustomColors.map((color) => {
          const isSelected = value.toLowerCase() === color.toLowerCase();
          return (
            <div key={color} className="relative group">
              <button
                type="button"
                onClick={() => handleTempColorClick(color)}
                className={cn(
                  'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                  'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                  'border-2 border-dashed border-white/50',
                  isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
                )}
                style={{
                  backgroundColor: color,
                  ['--tw-ring-color' as string]: color
                }}
                title={t('settings.appearance.systemColor.custom')}
              >
                {isSelected && (
                  <CheckIcon className="size-4 text-white" weight="bold" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => handleRemoveTempColor(color, e)}
                className="absolute -top-1 -end-1 size-4 rounded-full bg-background-base border border-border-default flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-background-surface"
                title={t('settings.appearance.systemColor.remove')}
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
              onClick={handleAddNewClick}
              className="size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base border-2 border-dashed border-border-default hover:border-text-secondary"
              title={t('settings.appearance.systemColor.custom')}
            >
              <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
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
                    (isCurrentColorStarred || editingStarredColor) &&
                    'border-amber-400 bg-amber-50 dark:bg-amber-950/30'
                  )}
                  title={
                    editingStarredColor
                      ? t('settings.appearance.systemColor.star')
                      : isCurrentColorStarred
                        ? t('settings.appearance.systemColor.unstar')
                        : t('settings.appearance.systemColor.star')
                  }
                >
                  <StarIcon
                    className={cn(
                      'size-5 transition-colors',
                      isCurrentColorStarred || editingStarredColor
                        ? 'text-amber-500'
                        : 'text-text-tertiary'
                    )}
                    weight={isCurrentColorStarred || editingStarredColor ? 'fill' : 'regular'}
                  />
                </button>
                <HexColorInput
                  color={localColor}
                  onChange={handleColorChange}
                  prefixed
                  className="flex-1 h-10 px-3 font-mono text-sm uppercase w-full bg-background-base border border-border-default rounded-lg transition-colors focus:outline-none focus:border-primary text-text-primary"
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </AppearanceSection>
  );
}

