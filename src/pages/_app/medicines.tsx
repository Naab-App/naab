import { MedicinesTable } from '@/components/pages/_app/medicines';
import { useMedicinesPage } from '@/hooks/pages/_app/medicines-page';

export function MedicinesPage() {
  const medicinesPage = useMedicinesPage();

  return <MedicinesTable {...medicinesPage} />;
}
