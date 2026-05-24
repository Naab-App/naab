import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { MedicinesPageHook } from '@/hooks/pages/_app/medicines-page';

interface MedicinesTableProps {
  medicinesPage: MedicinesPageHook;
}

export function MedicinesTable(props: MedicinesTableProps) {
  return <DataTablePage {...props.medicinesPage.dataTablePageProps} />;
}
