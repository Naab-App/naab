import type { RtlScrollBehavior } from '@/@types/common/utils/rtl-scroll';

export const SCROLL_EDGE_EPSILON = 2;

let rtlScrollBehaviorCache: RtlScrollBehavior | null = null;

function detectRtlScrollBehavior(): RtlScrollBehavior {
  if (rtlScrollBehaviorCache) return rtlScrollBehaviorCache;
  if (typeof document === 'undefined') return 'default';

  const scrollContainer = document.createElement('div');
  scrollContainer.style.cssText =
    'width:4px;height:1px;position:absolute;top:-9999px;overflow:scroll;direction:rtl';

  const content = document.createElement('div');
  content.style.width = '8px';
  content.style.height = '1px';
  scrollContainer.appendChild(content);
  document.body.appendChild(scrollContainer);

  try {
    if (scrollContainer.scrollLeft > 0) {
      rtlScrollBehaviorCache = 'default';
    } else {
      scrollContainer.scrollLeft = 1;
      rtlScrollBehaviorCache =
        scrollContainer.scrollLeft === 0 ? 'negative' : 'reverse';
    }
  } finally {
    scrollContainer.remove();
  }

  return rtlScrollBehaviorCache;
}

export function getMaxScrollLeft(container: HTMLElement): number {
  return Math.max(0, container.scrollWidth - container.clientWidth);
}

function transformRtlScrollLeft(
  value: number,
  maxScrollLeft: number,
  behavior: RtlScrollBehavior,
  toNormalized: boolean
): number {
  switch (behavior) {
    case 'negative':
      return toNormalized ? value + maxScrollLeft : value - maxScrollLeft;
    case 'reverse':
      return maxScrollLeft - value;
    default:
      return value;
  }
}

function isRtlContainer(container: HTMLElement): boolean {
  return getComputedStyle(container).direction === 'rtl';
}

export function getNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = getMaxScrollLeft(container);
  if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return 0;
  if (!isRtlContainer(container)) return container.scrollLeft;

  return transformRtlScrollLeft(
    container.scrollLeft,
    maxScrollLeft,
    detectRtlScrollBehavior(),
    true
  );
}

export function getRawScrollLeft(
  container: HTMLElement,
  normalizedScrollLeft: number
): number {
  const maxScrollLeft = getMaxScrollLeft(container);
  const clamped = Math.min(
    maxScrollLeft,
    Math.max(0, normalizedScrollLeft)
  );
  if (!isRtlContainer(container)) return clamped;

  return transformRtlScrollLeft(
    clamped,
    maxScrollLeft,
    detectRtlScrollBehavior(),
    false
  );
}
