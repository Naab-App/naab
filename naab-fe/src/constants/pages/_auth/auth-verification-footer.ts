export const AUTH_PAGE_FOOTER_LINK_CLASS =
  'inline-flex h-6 min-h-6 max-h-6 w-fit items-center justify-start rounded-lg p-0 text-start text-sm leading-6 font-medium text-text-primary opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline focus-visible:outline-none';

export const AUTH_PAGE_FOOTER_TEXT_CLASS =
  'inline-flex h-6 items-center leading-6';

export const AUTH_PAGE_FOOTER_BUTTON_LABEL_CLASS =
  'inline-flex h-6 min-w-0 items-center leading-6';

export function getResendCooldownMinWidthClassName(secondsRemaining: number) {
  if (secondsRemaining >= 10 && secondsRemaining <= 99) {
    return 'min-w-[112px]';
  }
  if (secondsRemaining >= 1 && secondsRemaining <= 9) {
    return 'min-w-[100px]';
  }

  return undefined;
}
