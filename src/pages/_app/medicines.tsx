import { MedicinesDialogs } from '@/components/dialogts/pages/_app/medicines/medicines-dialog/medicines-dialogs';
import { MedicinesTable } from '@/components/pages/_app/medicines';
import { useMedicinesPage } from '@/hooks/pages/_app/medicines-page';

export function MedicinesPage() {
  const medicinesPage = useMedicinesPage();

  return (
    <>
      <MedicinesTable {...medicinesPage} />
      <MedicinesDialogs medicinesPage={medicinesPage} />
    </>
  );
}
