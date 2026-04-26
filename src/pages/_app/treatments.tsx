import { TreatmentDialog } from '@/components/dialogts/pages/_app/treatments/treatments-dialog/treatment-dialog';
import { TreatmentsTable } from '@/components/pages/_app/treatments/treatments-table';
import { useTreatmentsPage } from '@/hooks/pages/_app/treatments-page';

export function TreatmentsPage() {
  const treatmentsPage = useTreatmentsPage();

  return (
    <>
      <TreatmentsTable {...treatmentsPage} />
      <TreatmentDialog
        treatmentDialog={treatmentsPage.treatments.treatmentDialog}
      />
    </>
  );
}
