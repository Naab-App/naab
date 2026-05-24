import { DeleteMedicineDialog } from '@/components/dialogts/pages/_app/medicines/medicines-dialog/delete-medicine-dialog';
import { MedicineDialog } from '@/components/dialogts/pages/_app/medicines/medicines-dialog/medicine-dialog';
import { MedicinesTable } from '@/components/pages/_app/medicines-table';
import { useMedicinesPage } from '@/hooks/pages/_app/medicines-page';

export function MedicinesPage() {
  const medicinesPage = useMedicinesPage();
  const { medicines } = medicinesPage;

  return (
    <>
      <MedicinesTable medicinesPage={medicinesPage} />
      <MedicineDialog
        isOpen={medicines.medicineDialog.isOpen}
        onClose={medicines.medicineDialog.close}
        medicine={medicines.medicineDialog.medicine}
      />
      <DeleteMedicineDialog deleteDialog={medicines.deleteDialog} />
    </>
  );
}
