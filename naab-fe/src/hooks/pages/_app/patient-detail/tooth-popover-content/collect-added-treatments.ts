import type { AddedTreatmentItem } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/added-treatment-item';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

function parseTimestamp(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

interface CollectAddedTreatmentsOptions {
  diagram: TeethDiagramHook;
  toothNumber: number;
}

export function collectAddedTreatments(
  options: CollectAddedTreatmentsOptions
): AddedTreatmentItem[] {
  const items: Array<{
    item: AddedTreatmentItem;
    createdAt: string;
    updatedAt: string;
  }> = [];

  const sourceVisits = options.diagram.selectedVisit
    ? [options.diagram.selectedVisit]
    : options.diagram.visits;

  for (const visit of sourceVisits) {
    if (visit.status === 'completed' || visit.status === 'cancelled') {
      continue;
    }

    for (const toothTreatment of visit.toothTreatments) {
      if (toothTreatment.toothNumber === options.toothNumber) {
        items.push({
          item: {
            id: toothTreatment.treatmentId,
            toothTreatmentId: toothTreatment.id,
            visitId: visit.id,
            name: toothTreatment.treatmentName,
            color: toothTreatment.treatmentColor,
            price: toothTreatment.effectivePrice
          },
          createdAt: toothTreatment.createdAt,
          updatedAt: toothTreatment.updatedAt
        });
      }
    }
  }

  items.sort((left, right) => {
    const createdDiff =
      parseTimestamp(right.createdAt) - parseTimestamp(left.createdAt);
    if (createdDiff !== 0) return createdDiff;

    return parseTimestamp(right.updatedAt) - parseTimestamp(left.updatedAt);
  });

  return items.map((entry) => entry.item);
}
