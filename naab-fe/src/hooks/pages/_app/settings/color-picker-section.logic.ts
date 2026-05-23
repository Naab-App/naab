import type { MouseEvent } from 'react';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import type { ColorTransitionCoords } from '@/utils/common/apply-preferences';

export const MAX_CUSTOM_COLORS = 10;
export const FOREGROUND_OVERRIDE_ORDER = ['auto', 'dark', 'light'] as const;

export const normalizeColor = (color: string) => color.toLowerCase();

export const isSameColor = (first: string, second: string) =>
  normalizeColor(first) === normalizeColor(second);

type StarClickAction =
  | {
      type: 'toggle-current-color';
      nextActiveAnchorKey: string | null;
      nextEditingStarredColor: string | null;
    }
  | {
      type: 'update-edited-starred-color';
      previousColor: string;
      nextColor: string;
    };

export function getStarClickAction(params: {
  editingStarredColor: string | null;
  isCurrentColorStarred: boolean;
  localColor: string;
}): StarClickAction {
  if (
    params.editingStarredColor &&
    !isSameColor(params.editingStarredColor, params.localColor)
  ) {
    return {
      type: 'update-edited-starred-color',
      previousColor: params.editingStarredColor,
      nextColor: params.localColor
    };
  }

  return {
    type: 'toggle-current-color',
    nextActiveAnchorKey: params.isCurrentColorStarred
      ? null
      : `starred-${params.localColor}`,
    nextEditingStarredColor: params.isCurrentColorStarred
      ? null
      : params.localColor
  };
}

export interface TempCustomColor {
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

export function getButtonCenterCoords(
  event: MouseEvent<HTMLButtonElement>
): ColorTransitionCoords {
  const rect = event.currentTarget.getBoundingClientRect();

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
}

export const isPresetColor = (color: string) =>
  COLOR_OPTIONS.some((option) => isSameColor(option.value, color));

export const isStarredColor = (color: string, starredColors: string[]) =>
  starredColors.some((value) => isSameColor(value, color));

export function isVisibleCustomColor(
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

export function buildVisibleCustomColors(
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

export function cleanupTempCustomColors(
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

export function countUniqueCustomColors(
  starredColors: string[],
  tempCustomColors: TempCustomColor[]
) {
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
}
