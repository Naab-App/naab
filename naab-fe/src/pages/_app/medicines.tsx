import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { MedicinesTable } from '@/components/pages/_app/medicines/medicines-table';
import { useMedicinesPage } from '@/hooks/pages/_app/medicines-page';

const loadMedicineDialogModule = () =>
  import('@/components/dialogts/pages/_app/medicines/medicines-dialog/medicine-dialog');

const loadDeleteMedicineDialogModule = () =>
  import('@/components/dialogts/pages/_app/medicines/medicines-dialog/delete-medicine-dialog');

const LazyMedicineDialog = lazy(() =>
  loadMedicineDialogModule().then((module) => ({
    default: module.MedicineDialog
  }))
);
const LazyDeleteMedicineDialog = lazy(() =>
  loadDeleteMedicineDialogModule().then((module) => ({
    default: module.DeleteMedicineDialog
  }))
);

export function MedicinesPage() {
  const medicinesPage = useMedicinesPage();
  const { medicines } = medicinesPage;

  return (
    <>
      <MedicinesTable {...medicinesPage} />
      <DeferredLazyRender
        isOpen={medicines.medicineDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadMedicineDialogModule}
        warmMountAfterIdle
      >
        <LazyMedicineDialog
          isOpen={medicines.medicineDialog.isOpen}
          onClose={medicines.medicineDialog.close}
          medicine={medicines.medicineDialog.medicine}
        />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={medicines.deleteDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteMedicineDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteMedicineDialog deleteDialog={medicines.deleteDialog} />
      </DeferredLazyRender>
    </>
  );
}
