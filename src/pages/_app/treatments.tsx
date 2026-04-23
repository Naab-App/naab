import { TreatmentsDialogs } from '@/components/dialogts/pages/_app/treatments/treatments-dialog/treatments-dialogs';
import { TreatmentsTable } from '@/components/pages/_app/treatments/treatments-table';
import { useTreatmentsPage } from '@/hooks/pages/_app/treatments-page';

export function TreatmentsPage() {
  const treatmentsPage = useTreatmentsPage();

  return (
    <>
      <TreatmentsTable {...treatmentsPage} />
      <TreatmentsDialogs treatmentsPage={treatmentsPage} />
    </>
  );
}
