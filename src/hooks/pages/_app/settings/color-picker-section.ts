import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import type {
  ColorTransitionCoords,
  ForegroundOverride
} from '@/utils/common/apply-preferences';

export interface UseColorPickerSectionOptions {
  value: string;
  onChange: (color: string, coords?: ColorTransitionCoords) => void;
  foregroundOverride: ForegroundOverride;
  onForegroundOverrideChange: (override: ForegroundOverride) => void;
}

interface TempCustomColor {
  id: string;
  color: string;
  order: number;
}

export interface VisibleCustomColor {
  anchorKey: string;
  color: string;
  order: number;
  source: 'starred' | 'temp';
  tempId?: string;
}

function getButtonCenterCoords(
  event: React.MouseEvent<HTMLButtonElement>
): ColorTransitionCoords {
  const rect = event.currentTarget.getBoundingClientRect();

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
}

const isStarredColor = (color: string, starredColors: string[]) =>
  starredColors.some((value) => value.toLowerCase() === color.toLowerCase());

const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some(
    (option) => option.value.toLowerCase() === color.toLowerCase()
  );

const MAX_CUSTOM_COLORS = 10;
const EMPTY_STARRED_COLORS: string[] = [];
const FOREGROUND_OVERRIDE_ORDER: ForegroundOverride[] = [
  'auto',
  'dark',
  'light'
];

export type ColorPickerSectionHook = ReturnType<typeof useColorPickerSection>;

export function useColorPickerSection(options: UseColorPickerSectionOptions) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [localColor, setLocalColor] = useState(options.value);
  const [editingStarredColor, setEditingStarredColor] = useState<string | null>(
    null
  );
  const [tempCustomColors, setTempCustomColors] = useState<TempCustomColor[]>(
    []
  );
  const [activeAnchorKey, setActiveAnchorKey] = useState<string | null>(null);
  const [anchorPosition, setAnchorPosition] = useState({ left: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<string, HTMLElement>>(new Map());
  const editingTempColorRef = useRef<string | null>(null);
  const pendingAddColorRef = useRef<string | null>(null);
  const isColorPickerInteractingRef = useRef(false);
  const colorPickerInteractionCleanupRef = useRef<(() => void) | null>(null);
  const deferredInteractionClearRef = useRef<number | null>(null);
  const tempColorIdRef = useRef(0);
  const colorOrderMapRef = useRef<Map<string, number>>(new Map());
  const nextColorOrderRef = useRef(0);
  const localColorRef = useRef(localColor);
  localColorRef.current = localColor;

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
    setLocalColor(options.value);
  }, [options.value]);

  useEffect(() => {
    for (const color of starredColors) {
      if (isPresetColor(color)) continue;
      getCustomColorOrder(color);
    }
  }, [starredColors, getCustomColorOrder]);

  useEffect(() => {
    if (isOpen) return;
    if (customColorCount >= MAX_CUSTOM_COLORS) return;

    const normalizedValue = options.value.toLowerCase();
    const isVisible =
      isPresetColor(options.value) ||
      isStarredColor(options.value, starredColors) ||
      tempCustomColors.some(
        (tempColor) => tempColor.color.toLowerCase() === normalizedValue
      );

    if (isVisible) return;

    setTempCustomColors((previous) => {
      if (
        previous.some(
          (tempColor) => tempColor.color.toLowerCase() === normalizedValue
        )
      ) {
        return previous;
      }

      return [...previous, createTempCustomColor(options.value)];
    });
  }, [
    options.value,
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
    const nextLeft =
      buttonRect.left - containerRect.left + buttonRect.width / 2;

    setAnchorPosition({ left: nextLeft });
  }, [activeAnchorKey]);

  const clearColorPickerInteraction = useCallback(() => {
    isColorPickerInteractingRef.current = false;
    colorPickerInteractionCleanupRef.current?.();
    colorPickerInteractionCleanupRef.current = null;
    if (deferredInteractionClearRef.current !== null) {
      cancelAnimationFrame(deferredInteractionClearRef.current);
      deferredInteractionClearRef.current = null;
    }
  }, []);

  const handleColorPickerInteractionStart = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }

    clearColorPickerInteraction();
    isColorPickerInteractingRef.current = true;

    const onPointerEnd = () => {
      colorPickerInteractionCleanupRef.current?.();
      colorPickerInteractionCleanupRef.current = null;
      deferredInteractionClearRef.current = requestAnimationFrame(() => {
        deferredInteractionClearRef.current = null;
        isColorPickerInteractingRef.current = false;
      });
    };

    window.addEventListener('pointerup', onPointerEnd, { once: true });
    window.addEventListener('pointercancel', onPointerEnd, { once: true });
    window.addEventListener('blur', onPointerEnd, { once: true });

    colorPickerInteractionCleanupRef.current = () => {
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('blur', onPointerEnd);
    };
  }, [clearColorPickerInteraction]);

  useEffect(() => {
    return () => {
      clearColorPickerInteraction();
    };
  }, [clearColorPickerInteraction]);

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

    customColors.sort((first, second) => first.order - second.order);

    return customColors;
  }, [starredColors, tempCustomColors, getCustomColorOrder]);

  const updateEditingTempColor = useCallback((newColor: string) => {
    const editingTempColorId = editingTempColorRef.current;
    if (editingTempColorId === null) return;

    setTempCustomColors((previous) =>
      previous.map((tempColor) =>
        tempColor.id === editingTempColorId
          ? { ...tempColor, color: newColor }
          : tempColor
      )
    );
  }, []);

  const handleColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      setLocalColor(color);
      if (color.toLowerCase() !== options.value.toLowerCase()) {
        options.onChange(color, coords);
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
        } else if (existingStarred) {
          editingTempColorRef.current = null;
          setEditingStarredColor(existingStarred);
        } else if (!isCustomColorLimitReached) {
          const newTempColor = createTempCustomColor(color);
          setTempCustomColors((previous) => [...previous, newTempColor]);
          editingTempColorRef.current = newTempColor.id;
        } else {
          editingTempColorRef.current = null;
        }

        pendingAddColorRef.current = null;

        return;
      }

      updateEditingTempColor(color);
    },
    [
      options,
      updateEditingTempColor,
      tempCustomColors,
      starredColors,
      createTempCustomColor,
      isCustomColorLimitReached
    ]
  );

  const starredColorsRef = useRef(starredColors);
  starredColorsRef.current = starredColors;

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open && isColorPickerInteractingRef.current) {
        return;
      }

      setIsOpen(open);
      if (!open) {
        clearColorPickerInteraction();
        setTempCustomColors((previous) => {
          let updated = previous;

          if (editingTempColorRef.current !== null) {
            const editingTempColorId = editingTempColorRef.current;
            updated = previous.map((tempColor) =>
              tempColor.id === editingTempColorId
                ? { ...tempColor, color: localColorRef.current }
                : tempColor
            );
          }

          updated = updated.filter((tempColor) => {
            if (isPresetColor(tempColor.color)) return false;
            if (isStarredColor(tempColor.color, starredColorsRef.current))
              return false;

            return true;
          });

          if (editingTempColorRef.current !== null) {
            const editingTempColor = updated.find(
              (tempColor) => tempColor.id === editingTempColorRef.current
            );

            if (editingTempColor) {
              const editingColorNormalized =
                editingTempColor.color.toLowerCase();
              updated = updated.filter(
                (tempColor) =>
                  tempColor.id === editingTempColorRef.current ||
                  tempColor.color.toLowerCase() !== editingColorNormalized
              );
            }
          }

          return updated;
        });

        editingTempColorRef.current = null;
        pendingAddColorRef.current = null;
        setEditingStarredColor(null);
        setActiveAnchorKey(null);
      }
    },
    [clearColorPickerInteraction]
  );

  const handleStarredColorClick = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = null;
      pendingAddColorRef.current = null;
      setLocalColor(color);
      if (color.toLowerCase() !== options.value.toLowerCase()) {
        options.onChange(color, coords);
      }
      setEditingStarredColor(color);
      setActiveAnchorKey(`starred-${color}`);
      if (!isOpen) setIsOpen(true);
    },
    [options, isOpen]
  );

  const handleTempColorClick = useCallback(
    (tempColorId: string, color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = tempColorId;
      pendingAddColorRef.current = null;
      setLocalColor(color);
      if (color.toLowerCase() !== options.value.toLowerCase()) {
        options.onChange(color, coords);
      }
      setEditingStarredColor(null);
      setActiveAnchorKey(`temp-${tempColorId}`);
      if (!isOpen) setIsOpen(true);
    },
    [options, isOpen]
  );

  const handlePresetColorClick = useCallback(
    (color: string, event: React.MouseEvent<HTMLButtonElement>) => {
      handleColorChange(color, getButtonCenterCoords(event));
      if (isOpen) handleOpenChange(false);
    },
    [handleColorChange, handleOpenChange, isOpen]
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
    pendingAddColorRef.current = options.value;
    setLocalColor(options.value);
    setActiveAnchorKey('add-new');
    if (!isOpen) setIsOpen(true);
  }, [options.value, isOpen, isCustomColorLimitReached, t]);

  const handleStarClick = useCallback(() => {
    if (editingStarredColor) {
      updateStarredColor(editingStarredColor, localColor);
      setEditingStarredColor(localColor);
      setActiveAnchorKey(`starred-${localColor}`);

      return;
    }

    toggleStarredColor(localColor);
    setTempCustomColors((previous) =>
      previous.filter(
        (tempColor) =>
          tempColor.color.toLowerCase() !== localColor.toLowerCase()
      )
    );
    editingTempColorRef.current = null;
    setActiveAnchorKey(`starred-${localColor}`);
  }, [localColor, editingStarredColor, toggleStarredColor, updateStarredColor]);

  const handleRemoveStarred = useCallback(
    (color: string, event: React.MouseEvent) => {
      event.stopPropagation();
      toggleStarredColor(color);

      if (color.toLowerCase() === options.value.toLowerCase()) {
        setTempCustomColors((previous) => {
          if (
            previous.some(
              (item) => item.color.toLowerCase() === color.toLowerCase()
            )
          ) {
            return previous;
          }

          return [...previous, createTempCustomColor(color)];
        });
      }
    },
    [toggleStarredColor, options.value, createTempCustomColor]
  );

  const handleRemoveTempColor = useCallback(
    (tempColorId: string, color: string, event: React.MouseEvent) => {
      event.stopPropagation();
      if (color.toLowerCase() === options.value.toLowerCase()) {
        return;
      }

      setTempCustomColors((previous) =>
        previous.filter((item) => item.id !== tempColorId)
      );
      if (editingTempColorRef.current === tempColorId) {
        editingTempColorRef.current = null;
      }
    },
    [options.value]
  );

  const handleCustomColorClick = useCallback(
    (
      customColor: VisibleCustomColor,
      event: React.MouseEvent<HTMLButtonElement>
    ) => {
      if (customColor.source === 'starred') {
        handleStarredColorClick(
          customColor.color,
          getButtonCenterCoords(event)
        );

        return;
      }

      if (!customColor.tempId) {
        return;
      }

      handleTempColorClick(
        customColor.tempId,
        customColor.color,
        getButtonCenterCoords(event)
      );
    },
    [handleStarredColorClick, handleTempColorClick]
  );

  const handleRemoveCustomColor = useCallback(
    (
      customColor: VisibleCustomColor,
      event: React.MouseEvent<HTMLButtonElement>
    ) => {
      if (customColor.source === 'starred') {
        handleRemoveStarred(customColor.color, event);

        return;
      }

      if (!customColor.tempId) {
        return;
      }

      handleRemoveTempColor(customColor.tempId, customColor.color, event);
    },
    [handleRemoveStarred, handleRemoveTempColor]
  );

  const registerAnchorElement = useCallback(
    (anchorKey: string, element: HTMLElement | null) => {
      if (element) {
        buttonRefs.current.set(anchorKey, element);

        return;
      }

      buttonRefs.current.delete(anchorKey);
    },
    []
  );

  const foregroundOverrideRef = useRef(options.foregroundOverride);
  foregroundOverrideRef.current = options.foregroundOverride;

  const onForegroundOverrideChangeRef = useRef(
    options.onForegroundOverrideChange
  );
  onForegroundOverrideChangeRef.current = options.onForegroundOverrideChange;

  const handleForegroundOverrideToggle = useCallback(() => {
    const currentIndex = FOREGROUND_OVERRIDE_ORDER.indexOf(
      foregroundOverrideRef.current
    );
    const nextIndex = (currentIndex + 1) % FOREGROUND_OVERRIDE_ORDER.length;
    const nextOverride = FOREGROUND_OVERRIDE_ORDER[nextIndex] ?? 'auto';
    onForegroundOverrideChangeRef.current(nextOverride);
  }, []);

  return {
    containerRef,
    isOpen,
    localColor,
    editingStarredColor,
    activeAnchorKey,
    anchorPosition,
    visibleCustomColors,
    isCurrentColorStarred,
    isCustomColorLimitReached,
    maxCustomColors: MAX_CUSTOM_COLORS,
    foregroundOverride: options.foregroundOverride,
    handleOpenChange,
    handleColorPickerInteractionStart,
    handleColorChange,
    handlePresetColorClick,
    handleCustomColorClick,
    handleAddNewClick,
    handleStarClick,
    handleRemoveCustomColor,
    handleForegroundOverrideToggle,
    registerAnchorElement
  };
}
