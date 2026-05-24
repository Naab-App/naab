import { createClientId } from '@/utils/common/client-id';

export const DEFAULT_CREATED_VISIT_DURATION_MINUTES = 15;
export const NEW_VISIT_AUTO_SAVE_DELAY_MS = 220;

export function generateTempVisitId(): string {
  return `temp-${createClientId()}`;
}
