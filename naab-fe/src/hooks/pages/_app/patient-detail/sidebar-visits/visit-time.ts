import type { VisitResponse } from '@/lib/convex/data/visits';

export function getTimestamp(value: string | null | undefined): number {
  if (!value) {
    return 0;
  }

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

export function getVisitCreatedTimestamp(visit: Pick<VisitResponse, 'createdAt'>) {
  return getTimestamp(visit.createdAt);
}

export function getVisitStartTimestamp(
  visit: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
) {
  return getTimestamp(visit.scheduledAt) || getVisitCreatedTimestamp(visit);
}

export function compareVisitsByStartTime(
  left: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>,
  right: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
) {
  return (
    getVisitStartTimestamp(left) - getVisitStartTimestamp(right) ||
    getVisitCreatedTimestamp(left) - getVisitCreatedTimestamp(right)
  );
}
