import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  CheckIcon,
  PencilSimpleIcon,
  PlusIcon,
  StarIcon,
  XIcon
} from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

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
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common';
import {
  type ColorTransitionCoords,
  getContrastForeground
} from '@/utils/common/apply-preferences';

import { AppearanceSection } from './appearance-section';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string, coords?: ColorTransitionCoords) => void;
}

interface TempCustomColor {
  id: string;
  color: string;
  order: number;
}

interface VisibleCustomColor {
  anchorKey: string;
  color: string;
  order: number;
  source: 'starred' | 'temp';
  tempId?: string;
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

const MAX_CUSTOM_COLORS = 10;
const EMPTY_STARRED_COLORS: string[] = [];

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { value, onChange } = props;
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [localColor, setLocalColor] = useState(value);
  const [editingStarredColor, setEditingStarredColor] = useState<string | null>(
    null
  );
  const [tempCustomColors, setTempCustomColors] = useState<TempCustomColor[]>(
    []
  );
  const [activeAnchorKey, setActiveAnchorKey] = useState<string | null>(null);
  const [anchorPosition, setAnchorPosition] = useState({ left: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const editingTempColorRef = useRef<string | null>(null);
  const pendingAddColorRef = useRef<string | null>(null);
  const tempColorIdRef = useRef(0);
  const colorOrderMapRef = useRef<Map<string, number>>(new Map());
  const nextColorOrderRef = useRef(0);

  const getCustomColorOrder = useCallback((color: string): number => {
    const normalizedColor = color.toLowerCase();
    const existingOrder = colorOrderMapRef.current.get(normalizedColor);
    if (existingOrder !== undefined) return existingOrder;

    const newOrder = nextColorOrderRef.current;
    nextColorOrderRef.current += 1;
    colorOrderMapRef.current.set(normalizedColor, newOrder);
    return newOrder;
  }, []);

  const createTempCustomColor = useCallback(
    (color: string): TempCustomColor => {
      tempColorIdRef.current += 1;
      return {
        id: `temp-${tempColorIdRef.current}`,
        color,
        order: getCustomColorOrder(color)
      };
    },
    [getCustomColorOrder]
  );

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
  const customColorCount = useMemo(() => {
    const uniqueCustomColors = new Set<string>();

    for (const color of starredColors) {
      if (isPresetColor(color)) continue;
      uniqueCustomColors.add(color.toLowerCase());
    }

    for (const tempColor of tempCustomColors) {
      if (isPresetColor(tempColor.color)) continue;
      if (isStarredColor(tempColor.color, starredColors)) continue;
      uniqueCustomColors.add(tempColor.color.toLowerCase());
    }

    return uniqueCustomColors.size;
  }, [starredColors, tempCustomColors]);
  const isCustomColorLimitReached = customColorCount >= MAX_CUSTOM_COLORS;

  useEffect(() => {
    setLocalColor(value);
  }, [value]);

  useEffect(() => {
    for (const color of starredColors) {
      if (isPresetColor(color)) continue;
      getCustomColorOrder(color);
    }
  }, [starredColors, getCustomColorOrder]);

  useEffect(() => {
    if (isOpen) return;
    if (customColorCount >= MAX_CUSTOM_COLORS) return;

    const normalizedValue = value.toLowerCase();
    const isVisible =
      isPresetColor(value) ||
      isStarredColor(value, starredColors) ||
      tempCustomColors.some(
        (tempColor) => tempColor.color.toLowerCase() === normalizedValue
      );

    if (isVisible) return;

    setTempCustomColors((prev) => {
      if (
        prev.some(
          (tempColor) => tempColor.color.toLowerCase() === normalizedValue
        )
      ) {
        return prev;
      }
      return [...prev, createTempCustomColor(value)];
    });
  }, [
    value,
    starredColors,
    tempCustomColors,
    isOpen,
    customColorCount,
    createTempCustomColor
  ]);

  useLayoutEffect(() => {
    if (!activeAnchorKey || !containerRef.current) return;

    const button = buttonRefs.current.get(activeAnchorKey);
    if (!button) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const newLeft = buttonRect.left - containerRect.left + buttonRect.width / 2;

    setAnchorPosition({ left: newLeft });
  }, [activeAnchorKey]);

  const visibleCustomColors = useMemo((): VisibleCustomColor[] => {
    const customColors: VisibleCustomColor[] = [];

    for (const color of starredColors) {
      if (isPresetColor(color)) continue;
      customColors.push({
        anchorKey: `starred-${color}`,
        color,
        order: getCustomColorOrder(color),
        source: 'starred'
      });
    }

    for (const tempColor of tempCustomColors) {
      if (isPresetColor(tempColor.color)) continue;
      if (isStarredColor(tempColor.color, starredColors)) continue;

      customColors.push({
        anchorKey: `temp-${tempColor.id}`,
        color: tempColor.color,
        order: tempColor.order,
        source: 'temp',
        tempId: tempColor.id
      });
    }

    customColors.sort((a, b) => a.order - b.order);
    return customColors;
  }, [starredColors, tempCustomColors, getCustomColorOrder]);

  const updateEditingTempColor = useCallback((newColor: string) => {
    const editingTempColorId = editingTempColorRef.current;
    if (editingTempColorId === null) return;

    setTempCustomColors((prev) =>
      prev.map((tempColor) =>
        tempColor.id === editingTempColorId
          ? { ...tempColor, color: newColor }
          : tempColor
      )
    );
  }, []);

  const handleColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      setLocalColor(color);
      if (color.toLowerCase() !== value.toLowerCase()) {
        onChange(color, coords);
      }

      const pendingAddColor = pendingAddColorRef.current;
      if (pendingAddColor !== null) {
        if (pendingAddColor.toLowerCase() === color.toLowerCase()) {
          return;
        }

        const existingTemp = tempCustomColors.find(
          (tempColor) => tempColor.color.toLowerCase() === color.toLowerCase()
        );
        const existingStarred = starredColors.find(
          (starredColor) => starredColor.toLowerCase() === color.toLowerCase()
        );

        if (existingTemp) {
          editingTempColorRef.current = existingTemp.id;
          setActiveAnchorKey(`temp-${existingTemp.id}`);
        } else if (existingStarred) {
          editingTempColorRef.current = null;
          setEditingStarredColor(existingStarred);
          setActiveAnchorKey(`starred-${existingStarred}`);
        } else if (!isCustomColorLimitReached) {
          const newTempColor = createTempCustomColor(color);
          setTempCustomColors((prev) => [...prev, newTempColor]);
          editingTempColorRef.current = newTempColor.id;
          setActiveAnchorKey(`temp-${newTempColor.id}`);
        } else {
          editingTempColorRef.current = null;
          setActiveAnchorKey(null);
        }

        pendingAddColorRef.current = null;
        return;
      }

      updateEditingTempColor(color);
    },
    [
      onChange,
      updateEditingTempColor,
      tempCustomColors,
      starredColors,
      createTempCustomColor,
      isCustomColorLimitReached,
      value
    ]
  );

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        setTempCustomColors((prev) => {
          let updated = prev;

          if (editingTempColorRef.current !== null) {
            const editingTempColorId = editingTempColorRef.current;
            updated = prev.map((tempColor) =>
              tempColor.id === editingTempColorId
                ? { ...tempColor, color: localColor }
                : tempColor
            );
          }

          return updated.filter((tempColor) => {
            if (isPresetColor(tempColor.color)) return false;
            if (isStarredColor(tempColor.color, starredColors)) return false;
            return true;
          });
        });

        editingTempColorRef.current = null;
        pendingAddColorRef.current = null;
        setEditingStarredColor(null);
        setActiveAnchorKey(null);
      }
    },
    [localColor, starredColors]
  );

  const handleStarredColorClick = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = null;
      pendingAddColorRef.current = null;
      setLocalColor(color);
      if (color.toLowerCase() !== value.toLowerCase()) {
        onChange(color, coords);
      }
      setEditingStarredColor(color);
      setActiveAnchorKey(`starred-${color}`);
      if (!isOpen) setIsOpen(true);
    },
    [onChange, isOpen, value]
  );

  const handleTempColorClick = useCallback(
    (tempColorId: string, color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = tempColorId;
      pendingAddColorRef.current = null;
      setLocalColor(color);
      if (color.toLowerCase() !== value.toLowerCase()) {
        onChange(color, coords);
      }
      setEditingStarredColor(null);
      setActiveAnchorKey(`temp-${tempColorId}`);
      if (!isOpen) setIsOpen(true);
    },
    [onChange, isOpen, value]
  );

  const handleAddNewClick = useCallback(() => {
    if (isCustomColorLimitReached) {
      toast.error(
        t('settings.appearance.systemColor.maxColorsReached', {
          count: MAX_CUSTOM_COLORS
        })
      );
      return;
    }

    setEditingStarredColor(null);
    editingTempColorRef.current = null;
    pendingAddColorRef.current = value;
    setLocalColor(value);
    setActiveAnchorKey('add-new');
    if (!isOpen) setIsOpen(true);
  }, [value, isOpen, isCustomColorLimitReached, t]);

  const handleStarClick = useCallback(() => {
    if (editingStarredColor) {
      updateStarredColor(editingStarredColor, localColor);
      setEditingStarredColor(localColor);
      setActiveAnchorKey(`starred-${localColor}`);
    } else {
      toggleStarredColor(localColor);
      setTempCustomColors((prev) =>
        prev.filter(
          (tempColor) =>
            tempColor.color.toLowerCase() !== localColor.toLowerCase()
        )
      );
      editingTempColorRef.current = null;
      setActiveAnchorKey(`starred-${localColor}`);
    }
  }, [localColor, editingStarredColor, toggleStarredColor, updateStarredColor]);

  const handleRemoveStarred = useCallback(
    (color: string, e: React.MouseEvent) => {
      e.stopPropagation();
      toggleStarredColor(color);
      if (color.toLowerCase() === value.toLowerCase()) {
        setTempCustomColors((prev) => {
          if (
            prev.some(
              (item) => item.color.toLowerCase() === color.toLowerCase()
            )
          ) {
            return prev;
          }
          return [...prev, createTempCustomColor(color)];
        });
      }
    },
    [toggleStarredColor, value, createTempCustomColor]
  );

  const handleRemoveTempColor = useCallback(
    (tempColorId: string, color: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (color.toLowerCase() === value.toLowerCase()) {
        return;
      }
      setTempCustomColors((prev) =>
        prev.filter((item) => item.id !== tempColorId)
      );
      if (editingTempColorRef.current === tempColorId) {
        editingTempColorRef.current = null;
      }
    },
    [value]
  );

  return (
    <AppearanceSection
      title={t('settings.appearance.systemColor.title')}
      description={t('settings.appearance.systemColor.description')}
    >
      <div ref={containerRef} className="relative flex items-center gap-x-2">
        {COLOR_OPTIONS.map((color) => {
          const isSelected = value.toLowerCase() === color.value.toLowerCase();
          const swatchForeground = getContrastForeground(color.value);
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
                <CheckIcon
                  className="size-4"
                  weight="bold"
                  style={{ color: swatchForeground }}
                />
              )}
            </Button>
          );
        })}
        {visibleCustomColors.map((customColor) => {
          const isSelected =
            value.toLowerCase() === customColor.color.toLowerCase();
          const isStarred = customColor.source === 'starred';
          const tempId = customColor.tempId;
          const customSwatchForeground = getContrastForeground(
            customColor.color
          );
          const buttonTitle = isStarred
            ? t('settings.appearance.systemColor.starred')
            : t('settings.appearance.systemColor.custom');

          return (
            <div
              key={customColor.anchorKey}
              className="relative group"
              ref={(el) => {
                if (el) {
                  buttonRefs.current.set(
                    customColor.anchorKey,
                    el as unknown as HTMLButtonElement
                  );
                } else {
                  buttonRefs.current.delete(customColor.anchorKey);
                }
              }}
            >
              <Button
                type="button"
                variant="ghost"
                size="equal"
                roundness="full"
                onClick={(e) => {
                  if (isStarred) {
                    handleStarredColorClick(
                      customColor.color,
                      getButtonCenterCoords(e)
                    );
                    return;
                  }

                  if (!tempId) {
                    return;
                  }

                  handleTempColorClick(
                    tempId,
                    customColor.color,
                    getButtonCenterCoords(e)
                  );
                }}
                className={cn(
                  'size-8 p-0 transition-all duration-200 hover:scale-110',
                  !isStarred &&
                    cn(
                      'border-2 border-dashed',
                      customSwatchForeground === '#ffffff'
                        ? 'border-white/50'
                        : 'border-black/20'
                    ),
                  isSelected &&
                    'ring-2 ring-offset-2 ring-offset-background-base'
                )}
                style={{
                  backgroundColor: customColor.color,
                  ['--tw-ring-color' as string]: customColor.color
                }}
                title={buttonTitle}
              >
                {isSelected ? (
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
              {!isSelected && (
                <Button
                  type="button"
                  variant="outline"
                  size="equal"
                  roundness="full"
                  onClick={(e) => {
                    if (isStarred) {
                      handleRemoveStarred(customColor.color, e);
                      return;
                    }

                    if (!tempId) {
                      return;
                    }

                    handleRemoveTempColor(tempId, customColor.color, e);
                  }}
                  className="absolute -top-1 -end-1 size-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  title={
                    isStarred
                      ? t('settings.appearance.systemColor.unstar')
                      : t('settings.appearance.systemColor.remove')
                  }
                >
                  <XIcon
                    className="size-2.5 text-text-secondary"
                    weight="bold"
                  />
                </Button>
              )}
            </div>
          );
        })}
        <Tooltip open={isCustomColorLimitReached ? undefined : false}>
          <TooltipTrigger
            render={
              <div
                ref={(el) => {
                  if (el)
                    buttonRefs.current.set(
                      'add-new',
                      el as unknown as HTMLButtonElement
                    );
                  else buttonRefs.current.delete('add-new');
                }}
              />
            }
          >
            <Button
              type="button"
              variant="ghost"
              size="equal"
              roundness="full"
              onClick={handleAddNewClick}
              className={cn(
                'size-8 p-0 border-2 border-dashed transition-all duration-200',
                isCustomColorLimitReached
                  ? 'border-border-default text-text-tertiary opacity-60 cursor-not-allowed'
                  : 'border-border-default hover:border-text-secondary hover:scale-110'
              )}
              title={t('settings.appearance.systemColor.custom')}
            >
              <PlusIcon className="size-4 text-text-tertiary" weight="bold" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" variant="error">
            {t('settings.appearance.systemColor.maxColorsReached', {
              count: MAX_CUSTOM_COLORS
            })}
          </TooltipContent>
        </Tooltip>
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
