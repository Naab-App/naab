/**
 * Touch-capable / coarse-pointer detection for autofocus. Uses media queries and
 * max touch points, not viewport width. Bottom-sheet (drawer) UIs still skip
 * programmatic first-field focus in their own handlers — this helper does not
 * encode that layout rule.
 */
export function canAutoFocus(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return true;
  }

  const anyPointerFine = window.matchMedia('(any-pointer: fine)').matches;
  const hasAnyCoarsePointer = window.matchMedia(
    '(any-pointer: coarse)'
  ).matches;
  const hasTouchPoints =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  const result = anyPointerFine
    ? true
    : !(hasAnyCoarsePointer || hasTouchPoints);

  return result;
}
