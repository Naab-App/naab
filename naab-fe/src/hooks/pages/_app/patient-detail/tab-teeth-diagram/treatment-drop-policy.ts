import type { DentitionMode, VisitResponse } from '@/lib/convex/data/visits';
import { getVisitDentition } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';

export interface TreatmentDropPolicyContext {
  selectedVisit: VisitResponse | null;
  selectedVisitId: string | null;
  activeDentition: DentitionMode;
  visits: VisitResponse[];
}

export function resolveTargetVisitForDrop(
  context: TreatmentDropPolicyContext
): VisitResponse | null {
  if (context.selectedVisit) {
    return context.selectedVisit;
  }

  if (!context.selectedVisitId) {
    return (
      context.visits.find(
        (visit) =>
          visit.status === 'draft' &&
          getVisitDentition(visit) === context.activeDentition
      ) ?? null
    );
  }

  return (
    context.visits.find((visit) => visit.id === context.selectedVisitId) ?? null
  );
}

export function isTreatmentDropDisabled(
  toothNumber: number,
  treatmentId: string,
  context: TreatmentDropPolicyContext
): boolean {
  const targetVisit = resolveTargetVisitForDrop(context);
  if (!targetVisit) {
    return false;
  }

  return targetVisit.toothTreatments.some(
    (toothTreatment) =>
      toothTreatment.toothNumber === toothNumber &&
      toothTreatment.treatmentId === treatmentId
  );
}
