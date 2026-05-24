import type { VisitResponse } from '@/lib/convex/data/visits';

export function isVisitEditLocked(_visit: VisitResponse | null): boolean {
  return false;
}
