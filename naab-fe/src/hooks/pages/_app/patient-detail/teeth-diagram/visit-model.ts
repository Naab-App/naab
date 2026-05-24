import type { DentitionMode, VisitResponse } from '@/lib/convex/data/visits';
import { areArraysEqual } from '@/utils/common/arrays';

export interface TreatmentCatalogItem {
  id: string;
  name: string;
  color: string;
  price: string;
  code?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export function isProvisionalTreatmentId(treatmentId: string): boolean {
  return treatmentId.startsWith('local-treatment-');
}

export type ToothTreatmentMap = Record<
  number,
  { color: string; treatmentIds: string[] }
>;

export function getToothTreatmentAssignmentKey(
  toothNumber: number,
  treatmentId: string
): string {
  return `${toothNumber}:${treatmentId}`;
}

export function getVisitDentition(visit: {
  dentition?: DentitionMode | null;
}): DentitionMode {
  return visit.dentition ?? 'adult';
}

function parseIsoTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

export function compareTreatmentCatalogNewestFirst(
  a: TreatmentCatalogItem,
  b: TreatmentCatalogItem
): number {
  const createdDiff =
    parseIsoTimestamp(b.createdAt) - parseIsoTimestamp(a.createdAt);
  if (createdDiff !== 0) return createdDiff;

  const updatedDiff =
    parseIsoTimestamp(b.updatedAt) - parseIsoTimestamp(a.updatedAt);
  if (updatedDiff !== 0) return updatedDiff;

  return a.name.localeCompare(b.name);
}

export function getVisitSortTimestamp(
  visit: Pick<VisitResponse, 'scheduledAt' | 'createdAt'>
): number {
  const source = visit.scheduledAt ?? visit.createdAt;
  const parsed = new Date(source).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

export function pickFallbackVisitWhenCurrentMissing(
  missingVisitId: string,
  visibleVisits: VisitResponse[],
  unfilteredVisits: VisitResponse[]
): string | null {
  const missingMeta = unfilteredVisits.find((v) => v.id === missingVisitId);
  const planId = missingMeta?.treatmentPlanId ?? null;

  if (planId) {
    const samePlanVisible = visibleVisits
      .filter((v) => v.treatmentPlanId === planId)
      .sort((a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b));
    const firstSamePlan = samePlanVisible[0];

    if (firstSamePlan) {
      return firstSamePlan.id;
    }
  }

  const sortedVisible = [...visibleVisits].sort(
    (a, b) => getVisitSortTimestamp(a) - getVisitSortTimestamp(b)
  );

  return sortedVisible[0]?.id ?? null;
}

export function areNumberMapsEqual(
  left: Map<string, number>,
  right: Map<string, number>
): boolean {
  if (left.size !== right.size) {
    return false;
  }

  for (const [key, value] of left) {
    if (right.get(key) !== value) {
      return false;
    }
  }

  return true;
}

export function areToothTreatmentMapsEqual(
  left: ToothTreatmentMap,
  right: ToothTreatmentMap
): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) {
    return false;
  }

  return leftKeys.every((key) => {
    const leftEntry = left[Number(key)];
    const rightEntry = right[Number(key)];

    if (!leftEntry || !rightEntry) {
      return false;
    }

    return (
      leftEntry.color === rightEntry.color &&
      areArraysEqual(leftEntry.treatmentIds, rightEntry.treatmentIds)
    );
  });
}
