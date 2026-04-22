import type { ConvexMedicine } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from 'convex/react';

type MedicineSortBy =
  | 'createdAt'
  | 'dosage'
  | 'duration'
  | 'frequency'
  | 'name'
  | 'route'
  | 'updatedAt';

type MedicineTab = 'single' | 'multiple';

interface UseConvexMedicinesListOptions {
  enabled?: boolean;
  search?: string;
  sortBy?: MedicineSortBy;
  sortOrder?: 'asc' | 'desc';
  tab?: MedicineTab;
}

const EMPTY_MEDICINES: ConvexMedicine[] = [];

export function useConvexActiveClinic() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinic,
    activeClinicId: activeClinic?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinic === undefined
  };
}

export function useConvexMedicinesList(
  options: UseConvexMedicinesListOptions = {}
) {
  const convexActiveClinic = useConvexActiveClinic();
  const activeClinicId = convexActiveClinic.activeClinicId;
  const shouldSkip = activeClinicId === null || options.enabled === false;
  const result = useQuery(
    convexApi.medicines.list,
    shouldSkip
      ? 'skip'
      : {
          clinicId: activeClinicId,
          search: options.search,
          sortBy: options.sortBy,
          sortOrder: options.sortOrder,
          tab: options.tab
        }
  );

  return {
    activeClinicId,
    medicines: result?.data ?? EMPTY_MEDICINES,
    isLoading: !shouldSkip && result === undefined,
    isFetching: !shouldSkip && result === undefined
  };
}
