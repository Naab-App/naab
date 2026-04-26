import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { MedicinesTable } from '@/components/pages/_app/medicines/medicines-table';
import { useMedicinesPage } from '@/hooks/pages/_app/medicines-page';

const LazyMedicineDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/medicines/medicines-dialog/medicine-dialog').then(
    (module) => ({
      default: module.MedicineDialog
    })
  )
);
const LazyDeleteMedicineDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/medicines/medicines-dialog/delete-medicine-dialog').then(
    (module) => ({
      default: module.DeleteMedicineDialog
    })
  )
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
      >
        <LazyDeleteMedicineDialog deleteDialog={medicines.deleteDialog} />
      </DeferredLazyRender>
    </>
  );
}
