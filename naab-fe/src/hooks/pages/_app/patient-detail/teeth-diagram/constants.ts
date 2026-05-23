import type { VisitResponse } from '@/lib/convex/data/visits';
import { createClientId } from '@/utils/common/client-id';

export interface PriceOverrideState {
  treatmentId: string;
  treatmentName: string;
  originalPrice: number;
  overriddenPrice: number | null;
}

export interface PendingVisitIdResolution {
  promise: Promise<string | null>;
  resolve: (visitId: string | null) => void;
}

export const DEFAULT_CREATED_VISIT_DURATION_MINUTES = 15;
export const NEW_VISIT_AUTO_SAVE_DELAY_MS = 220;

export function isVisitEditLocked(_visit: VisitResponse | null): boolean {
  return false;
}

export function generateTempId(): string {
  return `temp-${createClientId()}`;
}
