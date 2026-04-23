import { TreatmentDialog } from '@/components/dialogts/pages/_app/treatments/treatments-dialog/treatment-dialog';
import type { TreatmentsPageResultHook } from '@/hooks/pages/_app/treatments-page';

interface TreatmentsDialogsProps {
  treatmentsPage: TreatmentsPageResultHook;
}

export function TreatmentsDialogs(props: TreatmentsDialogsProps) {
  return (
    <TreatmentDialog treatmentDialog={props.treatmentsPage.treatments.treatmentDialog} />
  );
}
