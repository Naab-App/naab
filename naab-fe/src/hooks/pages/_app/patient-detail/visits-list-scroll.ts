const VISIT_SCROLL_TOP_OFFSET_PX = 12;
const VISIT_SCROLL_BOTTOM_OFFSET_PX = 112;
const VISIT_SCROLL_EPSILON_PX = 2;

export function alignVisitInScrollContainer(
  container: HTMLDivElement,
  element: HTMLElement
): boolean {
  if (!element.isConnected) {
    return false;
  }

  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();
  const currentScrollTop = container.scrollTop;
  const visitTop = elementRect.top - containerRect.top + currentScrollTop;
  const visitBottom =
    elementRect.bottom - containerRect.top + currentScrollTop;
  const minVisibleTop = currentScrollTop + VISIT_SCROLL_TOP_OFFSET_PX;
  const maxVisibleBottom =
    currentScrollTop +
    container.clientHeight -
    VISIT_SCROLL_BOTTOM_OFFSET_PX;
  let nextScrollTop = currentScrollTop;

  if (visitTop < minVisibleTop) {
    nextScrollTop = visitTop - VISIT_SCROLL_TOP_OFFSET_PX;
  } else if (visitBottom > maxVisibleBottom) {
    nextScrollTop =
      visitBottom - container.clientHeight + VISIT_SCROLL_BOTTOM_OFFSET_PX;
  }

  const maxScrollTop = Math.max(
    0,
    container.scrollHeight - container.clientHeight
  );
  const clampedScrollTop = Math.max(0, Math.min(maxScrollTop, nextScrollTop));

  if (
    Math.abs(clampedScrollTop - currentScrollTop) <= VISIT_SCROLL_EPSILON_PX
  ) {
    return true;
  }

  container.scrollTop = clampedScrollTop;

  return true;
}
