import type { InputAdornmentSize } from '@/@types/common/utils/input-adornment';
import { cn } from '@/utils/common/cn';

export type { InputAdornmentSize } from '@/@types/common/utils/input-adornment';

const inputIconPadding = {
  md: { prefix: 'ps-3', suffix: 'pe-3' },
  lg: { prefix: 'ps-3', suffix: 'pe-3' },
  xl: { prefix: 'ps-3', suffix: 'pe-3' },
  '2xl': { prefix: 'ps-4', suffix: 'pe-4' },
  '3xl': { prefix: 'ps-4', suffix: 'pe-4' }
} satisfies Record<InputAdornmentSize, Record<'prefix' | 'suffix', string>>;

export function getInputIconClassName(
  size: InputAdornmentSize | null | undefined,
  position: 'prefix' | 'suffix',
  hasValue: boolean
) {
  const resolvedSize = size ?? 'lg';

  return cn(
    'z-0 flex shrink-0 transition-all duration-100',
    inputIconPadding[resolvedSize][position],
    hasValue ? 'text-text-primary' : 'text-text-tertiary'
  );
}

export function shouldSkipInputContainerFocus(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.closest(
      'input, button, a, textarea, select, [role="button"], [data-skip-input-focus]'
    ) != null
  );
}
