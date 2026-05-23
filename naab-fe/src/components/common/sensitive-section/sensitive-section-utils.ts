import type { SensitiveNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';

export function isSensitiveNumbersEnabled(
  state: SensitiveNumbersState
): boolean {
  return state.hideByDefault;
}
