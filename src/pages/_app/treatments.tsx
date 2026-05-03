import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { TreatmentsTable } from '@/components/pages/_app/treatments/treatments-table';
import { useTreatmentsPage } from '@/hooks/pages/_app/treatments-page';

const loadTreatmentDialogModule = () =>
  import('@/components/dialogts/pages/_app/treatments/treatments-dialog/treatment-dialog');

const LazyTreatmentDialog = lazy(() =>
  loadTreatmentDialogModule().then((module) => ({
    default: module.TreatmentDialog
  }))
);

export function TreatmentsPage() {
  const treatmentsPage = useTreatmentsPage();

  return (
    <>
      <TreatmentsTable {...treatmentsPage} />
      <DeferredLazyRender
        isOpen={treatmentsPage.treatments.treatmentDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadTreatmentDialogModule}
        warmMountAfterIdle
      >
        <LazyTreatmentDialog
          treatmentDialog={treatmentsPage.treatments.treatmentDialog}
        />
      </DeferredLazyRender>
    </>
  );
}
