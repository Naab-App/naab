export type FloatingPickerDirection = 'ltr' | 'rtl';

export interface FloatingPickerPosition {
  top?: number;
  bottom?: number;
  left: number;
  transformX: 'center' | 'left' | 'right';
}

interface FloatingPickerPositionParams {
  triggerElement?: HTMLElement | null;
  pickerHeight: number;
  pickerWidth: number;
  gap?: number;
  edgePadding?: number;
  fallbackTopOffset?: number;
}

const DEFAULT_GAP = 8;
const DEFAULT_EDGE_PADDING = 24;
const DEFAULT_FALLBACK_TOP_OFFSET = 200;

function isFloatingPickerDirection(
  value: string | null | undefined
): value is FloatingPickerDirection {
  return value === 'ltr' || value === 'rtl';
}

function clampToViewport(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

export function resolveFloatingPickerDirection(
  triggerElement: HTMLElement | null | undefined,
  fallbackDirection: FloatingPickerDirection
): FloatingPickerDirection {
  if (typeof window === 'undefined') return fallbackDirection;

  if (triggerElement) {
    const nearestDir = triggerElement.closest('[dir]')?.getAttribute('dir');
    if (isFloatingPickerDirection(nearestDir)) return nearestDir;

    const computedDirection = window.getComputedStyle(triggerElement).direction;
    if (isFloatingPickerDirection(computedDirection)) return computedDirection;
  }

  const documentDir = document.documentElement.getAttribute('dir');

  return isFloatingPickerDirection(documentDir)
    ? documentDir
    : fallbackDirection;
}

export function getFloatingPickerPosition(
  params: FloatingPickerPositionParams
): FloatingPickerPosition | null {
  if (typeof window === 'undefined') return null;

  const {
    triggerElement,
    pickerHeight,
    pickerWidth,
    gap = DEFAULT_GAP,
    edgePadding = DEFAULT_EDGE_PADDING,
    fallbackTopOffset = DEFAULT_FALLBACK_TOP_OFFSET
  } = params;

  if (!triggerElement) {
    return {
      top: clampToViewport(
        window.innerHeight / 2 - fallbackTopOffset,
        edgePadding,
        window.innerHeight - pickerHeight - edgePadding
      ),
      left: window.innerWidth / 2,
      transformX: 'center'
    };
  }

  const triggerRect = triggerElement.getBoundingClientRect();
  const spaceAbove = triggerRect.top;
  const spaceBelow = window.innerHeight - triggerRect.bottom;
  const triggerCenter = triggerRect.left + triggerRect.width / 2;
  const halfPickerWidth = pickerWidth / 2;
  const spaceLeft = triggerCenter;
  const spaceRight = window.innerWidth - triggerCenter;

  let left = triggerCenter;
  let transformX: FloatingPickerPosition['transformX'] = 'center';

  if (spaceLeft < halfPickerWidth + edgePadding) {
    left = edgePadding;
    transformX = 'left';
  } else if (spaceRight < halfPickerWidth + edgePadding) {
    left = window.innerWidth - edgePadding;
    transformX = 'right';
  }

  if (spaceAbove >= pickerHeight + gap || spaceAbove > spaceBelow) {
    return {
      bottom: clampToViewport(
        window.innerHeight - triggerRect.top + gap,
        edgePadding,
        window.innerHeight - pickerHeight - edgePadding
      ),
      left,
      transformX
    };
  }

  return {
    top: clampToViewport(
      triggerRect.bottom + gap,
      edgePadding,
      window.innerHeight - pickerHeight - edgePadding
    ),
    left,
    transformX
  };
}
