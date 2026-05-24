import { useMemo } from 'react';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';
import {
  useTreatmentDialog,
  type TreatmentDialogState
} from '@/hooks/pages/_app/treatments/use-treatment-dialog';

export function useStandaloneTreatmentDialog(): TreatmentsHook['treatmentDialog'] {
  const treatmentsSummary = treatmentsHooks.useGetTreatmentsSummary(undefined, {
    staleWhileRevalidate: true
  });
  const existingTreatments = useMemo(
    () =>
      (treatmentsSummary.data?.data ?? []).map((treatment) => ({
        id: treatment.id,
        name: treatment.name
      })),
    [treatmentsSummary.data]
  );

  return useTreatmentDialog({ existingTreatments });
}

export type StandaloneTreatmentDialogHook = TreatmentDialogState;
