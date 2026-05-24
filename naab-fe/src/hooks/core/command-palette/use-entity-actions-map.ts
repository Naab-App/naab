import { useMemo } from 'react';
import { useEntityActions } from '@/hooks/core/entity-actions';
import type { EntityActionsByType } from '@/hooks/core/command-palette/types';

export function useCommandPaletteEntityActionsMap(): EntityActionsByType {
  const branchActions = useEntityActions('branches');
  const treatmentActions = useEntityActions('treatments');
  const allergyActions = useEntityActions('allergies');
  const stockActions = useEntityActions('stock');
  const medicineActions = useEntityActions('medicines');
  const reportActions = useEntityActions('reports');

  return useMemo(
    () => ({
      branches: branchActions,
      treatments: treatmentActions,
      allergies: allergyActions,
      stock: stockActions,
      medicines: medicineActions,
      reports: reportActions
    }),
    [
      allergyActions,
      branchActions,
      medicineActions,
      reportActions,
      stockActions,
      treatmentActions
    ]
  );
}
