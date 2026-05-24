export const TIME_COLUMN_WIDTH = 72;
export const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

export function getCalendarScrollViewport(
  scrollArea: HTMLElement | null
): HTMLElement | null {
  return scrollArea?.querySelector<HTMLElement>(VIEWPORT_SELECTOR) ?? null;
}
