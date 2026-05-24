type FloatingPickerDirection = 'ltr' | 'rtl';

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

function parseDirection(
  value: string | null | undefined
): FloatingPickerDirection | null {
  if (value === 'ltr' || value === 'rtl') return value;

  return null;
}

function clampToViewport(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

export function resolveFloatingPickerDirection(
  triggerElement: HTMLElement | null | undefined,
  fallbackDirection: FloatingPickerDirection
): FloatingPickerDirection {
  if (typeof window === 'undefined') return fallbackDirection;

  return (
    parseDirection(triggerElement?.closest('[dir]')?.getAttribute('dir')) ??
    (triggerElement
      ? parseDirection(window.getComputedStyle(triggerElement).direction)
      : null) ??
    parseDirection(document.documentElement.getAttribute('dir')) ??
    fallbackDirection
  );
}

export function getFloatingPickerPosition(
  params: FloatingPickerPositionParams
): FloatingPickerPosition | null {
  if (typeof window === 'undefined') return null;

  const {
    triggerElement,
    pickerHeight,
    pickerWidth,
    gap = 8,
    edgePadding = 24,
    fallbackTopOffset = 200
  } = params;

  const maxTop = window.innerHeight - pickerHeight - edgePadding;

  if (!triggerElement) {
    return {
      top: clampToViewport(
        window.innerHeight / 2 - fallbackTopOffset,
        edgePadding,
        maxTop
      ),
      left: window.innerWidth / 2,
      transformX: 'center'
    };
  }

  const triggerRect = triggerElement.getBoundingClientRect();
  const triggerCenter = triggerRect.left + triggerRect.width / 2;
  const minHorizontal = pickerWidth / 2 + edgePadding;

  let left = triggerCenter;
  let transformX: FloatingPickerPosition['transformX'] = 'center';

  if (triggerCenter < minHorizontal) {
    left = edgePadding;
    transformX = 'left';
  } else if (window.innerWidth - triggerCenter < minHorizontal) {
    left = window.innerWidth - edgePadding;
    transformX = 'right';
  }

  const spaceAbove = triggerRect.top;
  const spaceBelow = window.innerHeight - triggerRect.bottom;
  const horizontal = { left, transformX };

  if (spaceAbove >= pickerHeight + gap || spaceAbove > spaceBelow) {
    return {
      bottom: clampToViewport(
        window.innerHeight - triggerRect.top + gap,
        edgePadding,
        maxTop
      ),
      ...horizontal
    };
  }

  return {
    top: clampToViewport(triggerRect.bottom + gap, edgePadding, maxTop),
    ...horizontal
  };
}
