import type { RtlScrollBehavior } from '@/@types/common/utils/rtl-scroll';

let rtlScrollBehaviorCache: RtlScrollBehavior | null = null;

const SCROLL_EDGE_EPSILON = 2;

function detectRtlScrollBehavior(): RtlScrollBehavior {
  if (rtlScrollBehaviorCache) return rtlScrollBehaviorCache;
  if (typeof document === 'undefined') return 'default';

  const scrollContainer = document.createElement('div');
  scrollContainer.style.width = '4px';
  scrollContainer.style.height = '1px';
  scrollContainer.style.position = 'absolute';
  scrollContainer.style.top = '-9999px';
  scrollContainer.style.overflow = 'scroll';
  scrollContainer.style.direction = 'rtl';

  const content = document.createElement('div');
  content.style.width = '8px';
  content.style.height = '1px';
  scrollContainer.appendChild(content);
  document.body.appendChild(scrollContainer);

  if (scrollContainer.scrollLeft > 0) {
    rtlScrollBehaviorCache = 'default';
  } else {
    scrollContainer.scrollLeft = 1;
    rtlScrollBehaviorCache =
      scrollContainer.scrollLeft === 0 ? 'negative' : 'reverse';
  }

  document.body.removeChild(scrollContainer);

  return rtlScrollBehaviorCache;
}

export function getMaxScrollLeft(container: HTMLElement): number {
  return Math.max(0, container.scrollWidth - container.clientWidth);
}

function normalizeRtlScrollLeft(
  rawScrollLeft: number,
  maxScrollLeft: number,
  rtlBehavior: RtlScrollBehavior
): number {
  switch (rtlBehavior) {
    case 'negative':
      return rawScrollLeft + maxScrollLeft;
    case 'reverse':
      return maxScrollLeft - rawScrollLeft;
    default:
      return rawScrollLeft;
  }
}

function getRawRtlScrollLeft(
  normalizedScrollLeft: number,
  maxScrollLeft: number,
  rtlBehavior: RtlScrollBehavior
): number {
  switch (rtlBehavior) {
    case 'negative':
      return normalizedScrollLeft - maxScrollLeft;
    case 'reverse':
      return maxScrollLeft - normalizedScrollLeft;
    default:
      return normalizedScrollLeft;
  }
}

export function getNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = getMaxScrollLeft(container);
  if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return 0;

  const direction = getComputedStyle(container).direction;
  if (direction !== 'rtl') return container.scrollLeft;

  const rtlBehavior = detectRtlScrollBehavior();

  return normalizeRtlScrollLeft(
    container.scrollLeft,
    maxScrollLeft,
    rtlBehavior
  );
}

export function getClampedNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = getMaxScrollLeft(container);

  return maxScrollLeft <= SCROLL_EDGE_EPSILON
    ? 0
    : Math.min(maxScrollLeft, Math.max(0, getNormalizedScrollLeft(container)));
}

export function getRawScrollLeft(
  container: HTMLElement,
  normalizedScrollLeft: number
): number {
  const maxScrollLeft = getMaxScrollLeft(container);
  const clampedScrollLeft = Math.min(
    maxScrollLeft,
    Math.max(0, normalizedScrollLeft)
  );
  const direction = getComputedStyle(container).direction;
  if (direction !== 'rtl') return clampedScrollLeft;

  const rtlBehavior = detectRtlScrollBehavior();

  return getRawRtlScrollLeft(clampedScrollLeft, maxScrollLeft, rtlBehavior);
}

export { SCROLL_EDGE_EPSILON };
