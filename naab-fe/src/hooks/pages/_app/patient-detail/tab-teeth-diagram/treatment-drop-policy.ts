import type { VisitResponse } from '@/lib/convex/data/visits';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface ResolveTargetVisitForDropOptions {
  selectedVisit: TeethDiagramHook['selectedVisit'];
  selectedVisitId: TeethDiagramHook['selectedVisitId'];
  visits: TeethDiagramHook['visits'];
  activeDentition: TeethDiagramHook['activeDentition'];
}

export function resolveTargetVisitForDrop(
  options: ResolveTargetVisitForDropOptions
): VisitResponse | null {
  if (options.selectedVisit) {
    return options.selectedVisit;
  }

  if (!options.selectedVisitId) {
    return (
      options.visits.find(
        (visit) =>
          visit.status === 'draft' &&
          visit.dentition === options.activeDentition
      ) ?? null
    );
  }

  return (
    options.visits.find((visit) => visit.id === options.selectedVisitId) ??
    null
  );
}

export function canPlaceTreatmentOnTooth(
  targetVisit: VisitResponse | null,
  toothNumber: number,
  treatmentId: string
): boolean {
  if (!targetVisit) return true;

  return !targetVisit.toothTreatments.some(
    (toothTreatment) =>
      toothTreatment.toothNumber === toothNumber &&
      toothTreatment.treatmentId === treatmentId
  );
}
