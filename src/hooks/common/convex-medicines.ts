import type { ConvexMedicine } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';

type MedicineSortBy =
  | 'createdAt'
  | 'dosage'
  | 'duration'
  | 'frequency'
  | 'name'
  | 'route'
  | 'updatedAt';

type MedicineTab = 'single' | 'multiple';

interface ConvexMedicinesListPropsHook {
  enabled?: boolean;
  search?: string;
  sortBy?: MedicineSortBy;
  sortOrder?: 'asc' | 'desc';
  tab?: MedicineTab;
}

const EMPTY_MEDICINES: ConvexMedicine[] = [];

export function useConvexActiveClinic() {
  const activeClinic = useQuery(convexApi.clinics.getActive, {});

  return {
    activeClinic,
    activeClinicId: activeClinic?.id ?? null,
    isLoading: activeClinic === undefined
  };
}

export function useConvexMedicinesList(
  props:ConvexMedicinesListPropsHook = {}
) {
  const convexActiveClinic = useConvexActiveClinic();
  const activeClinicId = convexActiveClinic.activeClinicId;
  const shouldSkip = activeClinicId === null || props.enabled === false;
  const result = useQuery(
    convexApi.medicines.list,
    shouldSkip
      ? 'skip'
      : {
          clinicId: activeClinicId,
          search: props.search,
          sortBy: props.sortBy,
          sortOrder: props.sortOrder,
          tab: props.tab
        }
  );

  return {
    activeClinicId,
    medicines: result?.data ?? EMPTY_MEDICINES,
    isLoading: !shouldSkip && result === undefined,
    isFetching: !shouldSkip && result === undefined
  };
}
