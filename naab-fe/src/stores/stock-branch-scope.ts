import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

export const ALL_BRANCH_STOCK_SCOPE_VALUE = '__all_branches__';

export const useStockBranchScopeStore = create<{
  scopesByClinicId: Record<string, string>;
  setStockBranchScope: (clinicId: string, scope: string) => void;
}>()(
  persist(
    (set) => ({
      scopesByClinicId: {},
      setStockBranchScope: (clinicId, scope) =>
        set((state) => ({
          scopesByClinicId: { ...state.scopesByClinicId, [clinicId]: scope }
        }))
    }),
    { name: 'stock-branch-scope', storage: createJSONStorage(createLocalStorageOrNoop) }
  )
);
