import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { ClinicStatsSection } from '@/components/pages/_app/clinic/clinic-stats-section';
import { ClinicTableSection } from '@/components/pages/_app/clinic/clinic-table-section';
import { useClinicPage } from '@/hooks/pages/_app/clinic/clinic-page';
import { useExpenseDetailDialog } from '@/hooks/pages/_app/clinic/expense-detail-dialog';

const LazyExpenseDetailDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/clinic/clinic-dialog/expense-detail-dialog').then(
    (module) => ({
      default: module.ExpenseDetailDialog
    })
  )
);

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
      <DeferredLazyRender
        isOpen={expenseDetailDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyExpenseDetailDialog expenseDetailDialog={expenseDetailDialog} />
      </DeferredLazyRender>
    </div>
  );
}
