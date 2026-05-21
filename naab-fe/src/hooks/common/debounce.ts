import { useDebouncedValue } from '@tanstack/react-pacer';

export function useDebounce<T>(value: T, delay: number): T {
  return useDebouncedValue(value, { wait: delay })[0];
}
