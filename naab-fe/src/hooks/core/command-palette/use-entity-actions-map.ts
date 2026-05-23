import { useMemo } from 'react';
import {
  type EntityActionType,
  useEntityActions
} from '@/hooks/core/entity-actions';

export function useCommandPaletteEntityActionsMap() {
  const branchActions = useEntityActions('branches');
  const treatmentActions = useEntityActions('treatments');
  const allergyActions = useEntityActions('allergies');
  const stockActions = useEntityActions('stock');
  const medicineActions = useEntityActions('medicines');
  const reportActions = useEntityActions('reports');

  return useMemo(
    () =>
      ({
        branches: branchActions,
        treatments: treatmentActions,
        allergies: allergyActions,
        stock: stockActions,
        medicines: medicineActions,
        reports: reportActions
      }) satisfies Record<EntityActionType, ReturnType<typeof useEntityActions>>,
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
