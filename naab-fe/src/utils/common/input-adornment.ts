import type { InputAdornmentSize } from '@/@types/common/utils/input-adornment';
import { cn } from '@/utils/common/cn';

const INPUT_CONTAINER_FOCUS_SKIP_SELECTOR =
  'input, button, a, textarea, select, [role="button"], [data-skip-input-focus]';

export function getInputIconClassName(
  size: InputAdornmentSize | null | undefined,
  position: 'prefix' | 'suffix',
  hasValue: boolean
) {
  const resolvedSize = size ?? 'lg';
  const isLarge = resolvedSize === '2xl' || resolvedSize === '3xl';
  const sidePadding =
    position === 'prefix'
      ? isLarge
        ? 'ps-4'
        : 'ps-3'
      : isLarge
        ? 'pe-4'
        : 'pe-3';

  return cn(
    'z-0 flex shrink-0 transition-all duration-100',
    sidePadding,
    hasValue ? 'text-text-primary' : 'text-text-tertiary'
  );
}

export function shouldSkipInputContainerFocus(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.closest(INPUT_CONTAINER_FOCUS_SKIP_SELECTOR) != null
  );
}
