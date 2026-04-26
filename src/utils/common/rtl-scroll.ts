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
    // Firefox uses a negative scrollLeft range; nudging past 0 snaps back to 0.
    // All current Chromium, WebKit, and Edge UAs with direction:rtl that accept a
    // positive nudge use the same 0..max left coordinate as LTR; only the legacy
    // "reverse" mapping is wrong (it breaks normalized scroll, hints, and arrow clicks).
    scrollContainer.scrollLeft = 1;
    rtlScrollBehaviorCache =
      scrollContainer.scrollLeft === 0 ? 'negative' : 'default';
  }

  document.body.removeChild(scrollContainer);

  return rtlScrollBehaviorCache;
}

export function getMaxScrollLeft(container: HTMLElement): number {
  return Math.max(0, container.scrollWidth - container.clientWidth);
}

export function getNormalizedScrollLeft(container: HTMLElement): number {
  const maxScrollLeft = getMaxScrollLeft(container);
  if (maxScrollLeft <= SCROLL_EDGE_EPSILON) return 0;

  const direction = getComputedStyle(container).direction;
  if (direction !== 'rtl') return container.scrollLeft;

  const rtlBehavior = detectRtlScrollBehavior();
  if (rtlBehavior === 'negative') {
    return container.scrollLeft + maxScrollLeft;
  }
  return container.scrollLeft;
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
  if (rtlBehavior === 'negative') {
    return clampedScrollLeft - maxScrollLeft;
  }
  return clampedScrollLeft;
}

export { SCROLL_EDGE_EPSILON };
