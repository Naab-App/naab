import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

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
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverAnchor,
  PopoverContent
} from '@/components/ui/popover';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import type { ColorTransitionCoords } from '@/utils/common/apply-preferences';
import { cn } from '@/utils/common';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string, coords?: ColorTransitionCoords) => void;
}

function getButtonCenterCoords(
  e: React.MouseEvent<HTMLButtonElement>
): ColorTransitionCoords {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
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
  const [activeAnchorKey, setActiveAnchorKey] = useState<string | null>(null);
  const [anchorPosition, setAnchorPosition] = useState({ left: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const editingTempColorRef = useRef<string | null>(null);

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

  useEffect(() => {
    setLocalColor(value);
  }, [value]);

  useEffect(() => {
    if (isOpen) return;

    const normalizedValue = value.toLowerCase();
    const isVisible =
      isPresetColor(value) ||
      isStarredColor(value, starredColors) ||
      tempCustomColors.some((color) => color.toLowerCase() === normalizedValue);

    if (isVisible) return;

    setTempCustomColors((prev) => {
      if (prev.some((color) => color.toLowerCase() === normalizedValue)) {
        return prev;
      }
      return [...prev, value];
    });
  }, [value, starredColors, tempCustomColors, isOpen]);

  useLayoutEffect(() => {
    if (!activeAnchorKey || !containerRef.current) return;

    const button = buttonRefs.current.get(activeAnchorKey);
    if (!button) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const newLeft = buttonRect.left - containerRect.left + buttonRect.width / 2;

    setAnchorPosition({ left: newLeft });
  }, [activeAnchorKey, starredColors, tempCustomColors]);

  const updateEditingTempColor = useCallback((newColor: string) => {
    if (editingTempColorRef.current === null) return;

    const prevColor = editingTempColorRef.current;
    setTempCustomColors((prev) =>
      prev.map((c) =>
        c.toLowerCase() === prevColor.toLowerCase() ? newColor : c
      )
    );
    editingTempColorRef.current = newColor;
  }, []);

  const handleColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      setLocalColor(color);
      onChange(color, coords);
      updateEditingTempColor(color);
    },
    [onChange, updateEditingTempColor]
  );

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        setTempCustomColors((prev) => {
          let updated = prev;

          if (editingTempColorRef.current !== null) {
            const prevColor = editingTempColorRef.current;
            updated = prev.map((c) =>
              c.toLowerCase() === prevColor.toLowerCase() ? localColor : c
            );
          }

          const seen = new Set<string>();
          return updated.filter((color) => {
            const normalized = color.toLowerCase();
            if (seen.has(normalized)) return false;
            seen.add(normalized);
            if (isPresetColor(color)) return false;
            if (isStarredColor(color, starredColors)) return false;
            return true;
          });
        });

        editingTempColorRef.current = null;
        setEditingStarredColor(null);
        setActiveAnchorKey(null);
      }
    },
    [localColor, starredColors]
  );

  const handleStarredColorClick = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = null;
      setLocalColor(color);
      onChange(color, coords);
      setEditingStarredColor(color);
      setActiveAnchorKey(`starred-${color}`);
      if (!isOpen) setIsOpen(true);
    },
    [onChange, isOpen]
  );

  const handleTempColorClick = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = color;
      setLocalColor(color);
      onChange(color, coords);
      setEditingStarredColor(null);
      setActiveAnchorKey(`temp-${color}`);
      if (!isOpen) setIsOpen(true);
    },
    [onChange, isOpen]
  );

  const handleAddNewClick = useCallback(() => {
    setEditingStarredColor(null);
    const initialColor = value;

    setTempCustomColors((prev) => [...prev, initialColor]);
    editingTempColorRef.current = initialColor;

    setLocalColor(initialColor);
    onChange(initialColor);
    setActiveAnchorKey('add-new');
    if (!isOpen) setIsOpen(true);
  }, [value, onChange, isOpen]);

  const handleStarClick = useCallback(() => {
    if (editingStarredColor) {
      updateStarredColor(editingStarredColor, localColor);
      setEditingStarredColor(localColor);
    } else {
      toggleStarredColor(localColor);
      setTempCustomColors((prev) =>
        prev.filter((c) => c.toLowerCase() !== localColor.toLowerCase())
      );
      editingTempColorRef.current = null;
    }
  }, [localColor, editingStarredColor, toggleStarredColor, updateStarredColor]);

  const handleRemoveStarred = useCallback(
    (color: string, e: React.MouseEvent) => {
      e.stopPropagation();
      toggleStarredColor(color);
      if (color.toLowerCase() === value.toLowerCase()) {
        setTempCustomColors((prev) => {
          if (prev.some((item) => item.toLowerCase() === color.toLowerCase())) {
            return prev;
          }
          return [...prev, color];
        });
      }
    },
    [toggleStarredColor, value]
  );

  const handleRemoveTempColor = useCallback(
    (color: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (color.toLowerCase() === value.toLowerCase()) {
        return;
      }
      setTempCustomColors((prev) =>
        prev.filter((c) => c.toLowerCase() !== color.toLowerCase())
      );
      if (editingTempColorRef.current?.toLowerCase() === color.toLowerCase()) {
        editingTempColorRef.current = null;
      }
    },
    [value]
  );

  const visibleTempColors = useMemo(() => {
    const seen = new Set<string>();
    return tempCustomColors.filter((color) => {
      const normalized = color.toLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      if (isPresetColor(color)) return false;
      if (isStarredColor(color, starredColors)) return false;
      return true;
    });
  }, [tempCustomColors, starredColors]);

  return (
    <AppearanceSection
      title={t('settings.appearance.systemColor.title')}
      description={t('settings.appearance.systemColor.description')}
    >
      <div ref={containerRef} className="relative flex items-center gap-x-2">
        {COLOR_OPTIONS.map((color) => {
          const isSelected =
            value.toLowerCase() === color.value.toLowerCase();
          return (
            <Button
              key={color.value}
              type="button"
              variant="ghost"
              size="equal"
              roundness="full"
              onClick={(e) =>
                handleColorChange(color.value, getButtonCenterCoords(e))
              }
              className={cn(
                'size-8 p-0 transition-all duration-200 hover:scale-110',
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
            </Button>
          );
        })}
        {starredColors.map((color) => {
          const isSelected = value.toLowerCase() === color.toLowerCase();
          const anchorKey = `starred-${color}`;
          return (
            <div
              key={color}
              className="relative group"
              ref={(el) => {
                if (el) buttonRefs.current.set(anchorKey, el as unknown as HTMLButtonElement);
                else buttonRefs.current.delete(anchorKey);
              }}
            >
              <Button
                type="button"
                variant="ghost"
                size="equal"
                roundness="full"
                onClick={(e) =>
                  handleStarredColorClick(color, getButtonCenterCoords(e))
                }
                className={cn(
                  'size-8 p-0 transition-all duration-200 hover:scale-110',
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
              </Button>
              <Button
                type="button"
                variant="outline"
                size="equal"
                roundness="full"
                onClick={(e) => handleRemoveStarred(color, e)}
                className="absolute -top-1 -end-1 size-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                title={t('settings.appearance.systemColor.unstar')}
              >
                <XIcon className="size-2.5 text-text-secondary" weight="bold" />
              </Button>
            </div>
          );
        })}
        {visibleTempColors.map((color) => {
          const isSelected = value.toLowerCase() === color.toLowerCase();
          const anchorKey = `temp-${color}`;
          return (
            <div
              key={color}
              className="relative group"
              ref={(el) => {
                if (el) buttonRefs.current.set(anchorKey, el as unknown as HTMLButtonElement);
                else buttonRefs.current.delete(anchorKey);
              }}
            >
              <Button
                type="button"
                variant="ghost"
                size="equal"
                roundness="full"
                onClick={(e) =>
                  handleTempColorClick(color, getButtonCenterCoords(e))
                }
                className={cn(
                  'size-8 p-0 transition-all duration-200 hover:scale-110 border-2 border-dashed border-white/50',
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
              </Button>
              <Button
                type="button"
                variant="outline"
                size="equal"
                roundness="full"
                onClick={(e) => handleRemoveTempColor(color, e)}
                className="absolute -top-1 -end-1 size-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                title={t('settings.appearance.systemColor.remove')}
              >
                <XIcon className="size-2.5 text-text-secondary" weight="bold" />
              </Button>
            </div>
          );
        })}
        <div
          ref={(el) => {
            if (el) buttonRefs.current.set('add-new', el as unknown as HTMLButtonElement);
            else buttonRefs.current.delete('add-new');
          }}
        >
          <Button
            type="button"
            variant="ghost"
            size="equal"
            roundness="full"
            onClick={handleAddNewClick}
            className="size-8 p-0 transition-all duration-200 hover:scale-110 border-2 border-dashed border-border-default hover:border-text-secondary"
            title={t('settings.appearance.systemColor.custom')}
          >
            <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
          </Button>
        </div>
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
          <PopoverAnchor
            className="absolute top-0 h-8 w-0 pointer-events-none transition-[left] duration-300 ease-out"
            style={{ left: anchorPosition.left }}
          />
          <PopoverContent className="w-72 p-0" align="center">
            <div className="flex flex-col">
              <div className="p-3">
                <HexColorPicker
                  color={localColor}
                  onChange={handleColorChange}
                  className="w-full!"
                />
              </div>
              <div className="flex items-center gap-x-3 px-3 pb-3">
                <div className="flex items-center gap-x-2">
                  <div
                    className="size-10 rounded-lg border border-border-default shrink-0 shadow-sm transition-colors duration-300"
                    style={{ backgroundColor: localColor }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="equal"
                    onClick={handleStarClick}
                    className={cn(
                      'size-10 transition-all duration-200 hover:scale-105 shrink-0',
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
                      weight={
                        isCurrentColorStarred || editingStarredColor
                          ? 'fill'
                          : 'regular'
                      }
                    />
                  </Button>
                </div>
                <div className="flex-1 flex items-center h-10 bg-background-base border border-border-default rounded-lg transition-colors focus-within:border-primary overflow-hidden">
                  <HexColorInput
                    color={localColor}
                    onChange={handleColorChange}
                    prefixed
                    className="flex-1 h-full px-3 font-mono text-sm uppercase w-full bg-transparent outline-none text-text-primary"
                  />
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </AppearanceSection>
  );
}
