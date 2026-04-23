import { ClinicDialogs } from '@/components/dialogts/pages/_app/clinic/clinic-dialog/clinic-dialogs';
import { ClinicStatsSection } from '@/components/pages/_app/clinic/clinic-stats-section';
import { ClinicTableSection } from '@/components/pages/_app/clinic/clinic-table-section';
import { useExpenseDetailDialog } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { useClinicPage } from '@/hooks/pages/_app/clinic/clinic-page';

export function ClinicPage() {
  const clinicPage = useClinicPage();
  const expenseDetailDialog = useExpenseDetailDialog();

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      <div className="flex gap-y-6 pt-6 w-full shrink-0">
        <ClinicStatsSection />
      </div>
      <ClinicTableSection
        clinicPage={clinicPage}
        expenseDetailDialog={expenseDetailDialog}
      />
      <ClinicDialogs expenseDetailDialog={expenseDetailDialog} />
    </div>
  );
}
