const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

export function canAutoScrollCalendarElement(
  element: Element,
  rootElement: HTMLElement | null
): boolean {
  const doc = element.ownerDocument;

  return (
    rootElement !== null &&
    rootElement.contains(element) &&
    element.matches(VIEWPORT_SELECTOR) &&
    element !== doc?.scrollingElement &&
    element !== doc?.documentElement &&
    element !== doc?.body
  );
}
