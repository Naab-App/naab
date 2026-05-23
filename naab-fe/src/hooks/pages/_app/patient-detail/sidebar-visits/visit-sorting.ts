import type { VisitResponse } from '@/lib/convex/data/visits';
import type {
  SidebarListItem,
  SidebarTreatmentPlanListItem
} from '@/hooks/pages/_app/patient-detail/sidebar-visits/types';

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

function getTreatmentPlanCreatedTimestamp(
  plan: SidebarTreatmentPlanListItem,
  visits: VisitResponse[]
): number {
  const sortCreatedAt = getTimestamp(plan.sortCreatedAt);
  if (sortCreatedAt > 0) {
    return sortCreatedAt;
  }

  return visits.reduce((oldestCreatedAt, visit) => {
    const visitCreatedAt = getVisitCreatedTimestamp(visit);

    if (visitCreatedAt === 0) {
      return oldestCreatedAt;
    }

    return oldestCreatedAt === 0
      ? visitCreatedAt
      : Math.min(oldestCreatedAt, visitCreatedAt);
  }, getTimestamp(plan.createdAt));
}

export function getSidebarListItemCreatedTimestamp(item: SidebarListItem): number {
  if (item.type === 'visit') {
    return getVisitCreatedTimestamp(item.visit);
  }

  return getTreatmentPlanCreatedTimestamp(item.plan, item.visits);
}
