import { TreatmentDialog } from '@/components/dialogts/pages/_app/treatment-dialog';
import { TreatmentsTable } from '@/components/pages/_app/treatments-table';
import { useTreatmentsPage } from '@/hooks/pages/_app/treatments-page';

export function TreatmentsPage() {
  const treatmentsPage = useTreatmentsPage();

  return (
    <>
      <TreatmentsTable treatmentsPage={treatmentsPage} />
      <TreatmentDialog
        treatmentDialog={treatmentsPage.treatments.treatmentDialog}
      />
    </>
  );
}
