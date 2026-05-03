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
import {
  getStarClickAction,
  isSameColor,
  normalizeColor
} from '@/hooks/pages/_app/settings/color-picker-section.logic';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import type {
  ColorTransitionCoords,
  ForegroundOverride
} from '@/utils/common/apply-preferences';

export interface ColorPickerSectionPropsHook {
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
  starredColors.some((value) => isSameColor(value, color));

const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some((option) => isSameColor(option.value, color));

function isVisibleCustomColor(
  color: string,
  starredColors: string[],
  tempCustomColors: TempCustomColor[]
) {
  return (
    isPresetColor(color) ||
    isStarredColor(color, starredColors) ||
    tempCustomColors.some((tempColor) => isSameColor(tempColor.color, color))
  );
}

function buildVisibleCustomColors(
  starredColors: string[],
  tempCustomColors: TempCustomColor[],
  getCustomColorOrder: (color: string) => number
): VisibleCustomColor[] {
  const customColors: VisibleCustomColor[] = [
    ...starredColors
      .filter((color) => !isPresetColor(color))
      .map((color) => ({
        anchorKey: `starred-${color}`,
        color,
        order: getCustomColorOrder(color),
        source: 'starred' as const
      })),
    ...tempCustomColors
      .filter(
        (tempColor) =>
          !isPresetColor(tempColor.color) &&
          !isStarredColor(tempColor.color, starredColors)
      )
      .map((tempColor) => ({
        anchorKey: `temp-${tempColor.id}`,
        color: tempColor.color,
        order: tempColor.order,
        source: 'temp' as const,
        tempId: tempColor.id
      }))
  ].sort((first, second) => first.order - second.order);

  const dedupedByColor: VisibleCustomColor[] = [];
  const seenNormalizedColors = new Set<string>();

  for (let index = customColors.length - 1; index >= 0; index -= 1) {
    const entry = customColors[index];
    const normalized = normalizeColor(entry.color);
    if (seenNormalizedColors.has(normalized)) continue;
    seenNormalizedColors.add(normalized);
    dedupedByColor.push(entry);
  }

  dedupedByColor.reverse();

  return dedupedByColor;
}

function cleanupTempCustomColors(
  tempCustomColors: TempCustomColor[],
  starredColors: string[],
  editingTempColorId: string | null,
  editingColor: string
) {
  const updatedColors =
    editingTempColorId === null
      ? tempCustomColors
      : tempCustomColors.map((tempColor) =>
          tempColor.id === editingTempColorId
            ? { ...tempColor, color: editingColor }
            : tempColor
        );

  const filteredColors = updatedColors.filter(
    (tempColor) =>
      !isPresetColor(tempColor.color) &&
      !isStarredColor(tempColor.color, starredColors)
  );

  if (editingTempColorId === null) {
    return filteredColors;
  }

  const editingTempColor = filteredColors.find(
    (tempColor) => tempColor.id === editingTempColorId
  );
  if (!editingTempColor) {
    return filteredColors;
  }

  return filteredColors.filter(
    (tempColor) =>
      tempColor.id === editingTempColorId ||
      !isSameColor(tempColor.color, editingTempColor.color)
  );
}

const MAX_CUSTOM_COLORS = 10;
const EMPTY_STARRED_COLORS: string[] = [];
const FOREGROUND_OVERRIDE_ORDER: ForegroundOverride[] = [
  'auto',
  'dark',
  'light'
];

export type ColorPickerSectionHook = ReturnType<typeof useColorPickerSection>;

export function useColorPickerSection(props: ColorPickerSectionPropsHook) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [localColor, setLocalColor] = useState(props.value);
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
      uniqueCustomColors.add(normalizeColor(color));
    }

    for (const tempColor of tempCustomColors) {
      if (isPresetColor(tempColor.color)) continue;
      if (isStarredColor(tempColor.color, starredColors)) continue;
      uniqueCustomColors.add(normalizeColor(tempColor.color));
    }

    return uniqueCustomColors.size;
  }, [starredColors, tempCustomColors]);

  const isCustomColorLimitReached = customColorCount >= MAX_CUSTOM_COLORS;

  useEffect(() => {
    setLocalColor(props.value);
  }, [props.value]);

  useEffect(() => {
    for (const color of starredColors) {
      if (isPresetColor(color)) continue;
      getCustomColorOrder(color);
    }
  }, [starredColors, getCustomColorOrder]);

  useEffect(() => {
    if (isOpen) return;
    if (customColorCount >= MAX_CUSTOM_COLORS) return;
    if (isVisibleCustomColor(props.value, starredColors, tempCustomColors))
      return;

    setTempCustomColors((previous) => {
      if (
        previous.some((tempColor) => isSameColor(tempColor.color, props.value))
      ) {
        return previous;
      }

      return [...previous, createTempCustomColor(props.value)];
    });
  }, [
    props.value,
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

  const visibleCustomColors = useMemo(
    () =>
      buildVisibleCustomColors(
        starredColors,
        tempCustomColors,
        getCustomColorOrder
      ),
    [starredColors, tempCustomColors, getCustomColorOrder]
  );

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

  const applySelectedColor = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      setLocalColor(color);
      if (!isSameColor(color, props.value)) {
        props.onChange(color, coords);
      }
    },
    [props]
  );

  const handleColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      applySelectedColor(color, coords);

      const pendingAddColor = pendingAddColorRef.current;
      if (pendingAddColor !== null) {
        if (isSameColor(pendingAddColor, color)) {
          return;
        }

        const existingTemp = tempCustomColors.find((tempColor) =>
          isSameColor(tempColor.color, color)
        );
        const existingStarred = starredColors.find((starredColor) =>
          isSameColor(starredColor, color)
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
      applySelectedColor,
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
        setTempCustomColors((previous) =>
          cleanupTempCustomColors(
            previous,
            starredColorsRef.current,
            editingTempColorRef.current,
            localColorRef.current
          )
        );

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
      applySelectedColor(color, coords);
      setEditingStarredColor(color);
      setActiveAnchorKey(`starred-${color}`);
      if (!isOpen) setIsOpen(true);
    },
    [applySelectedColor, isOpen]
  );

  const handleTempColorClick = useCallback(
    (tempColorId: string, color: string, coords?: ColorTransitionCoords) => {
      editingTempColorRef.current = tempColorId;
      pendingAddColorRef.current = null;
      applySelectedColor(color, coords);
      setEditingStarredColor(null);
      setActiveAnchorKey(`temp-${tempColorId}`);
      if (!isOpen) setIsOpen(true);
    },
    [applySelectedColor, isOpen]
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
    pendingAddColorRef.current = props.value;
    setLocalColor(props.value);
    setActiveAnchorKey('add-new');
    if (!isOpen) setIsOpen(true);
  }, [props.value, isOpen, isCustomColorLimitReached, t]);

  const handleStarClick = useCallback(() => {
    const action = getStarClickAction({
      editingStarredColor,
      isCurrentColorStarred,
      localColor
    });

    if (action.type === 'update-edited-starred-color') {
      updateStarredColor(action.previousColor, action.nextColor);
      setEditingStarredColor(action.nextColor);
      setActiveAnchorKey(`starred-${action.nextColor}`);

      return;
    }

    toggleStarredColor(localColor);
    setTempCustomColors((previous) =>
      previous.filter((tempColor) => !isSameColor(tempColor.color, localColor))
    );
    editingTempColorRef.current = null;
    setEditingStarredColor(action.nextEditingStarredColor);
    setActiveAnchorKey(action.nextActiveAnchorKey);
  }, [
    localColor,
    editingStarredColor,
    isCurrentColorStarred,
    toggleStarredColor,
    updateStarredColor
  ]);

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

  const foregroundOverrideRef = useRef(props.foregroundOverride);
  foregroundOverrideRef.current = props.foregroundOverride;

  const onForegroundOverrideChangeRef = useRef(
    props.onForegroundOverrideChange
  );
  onForegroundOverrideChangeRef.current = props.onForegroundOverrideChange;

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
    foregroundOverride: props.foregroundOverride,
    handleOpenChange,
    handleColorPickerInteractionStart,
    handleColorChange,
    handlePresetColorClick,
    handleCustomColorClick,
    handleAddNewClick,
    handleStarClick,
    handleForegroundOverrideToggle,
    registerAnchorElement
  };
}
