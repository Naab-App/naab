import { Suspense, lazy } from 'react';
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
      <Suspense fallback={null}>
        <LazyMedicineDialog
          isOpen={medicines.medicineDialog.isOpen}
          onClose={medicines.medicineDialog.close}
          medicine={medicines.medicineDialog.medicine}
        />
        <LazyDeleteMedicineDialog deleteDialog={medicines.deleteDialog} />
      </Suspense>
    </>
  );
}
