import { DeleteMedicineDialog } from '@/components/dialogts/pages/_app/medicines/medicines-dialog/delete-medicine-dialog';
import { MedicineDialog } from '@/components/dialogts/pages/_app/medicines/medicines-dialog/medicine-dialog';
import type { MedicinesPageResultHook } from '@/hooks/pages/_app/medicines-page';

interface MedicinesDialogsProps {
  medicinesPage: MedicinesPageResultHook;
}

export function MedicinesDialogs(props: MedicinesDialogsProps) {
  return (
    <>
      <MedicineDialog
        isOpen={props.medicinesPage.medicines.medicineDialog.isOpen}
        onClose={props.medicinesPage.medicines.medicineDialog.close}
        medicine={props.medicinesPage.medicines.medicineDialog.medicine}
      />
      <DeleteMedicineDialog deleteDialog={props.medicinesPage.medicines.deleteDialog} />
    </>
  );
}
