import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createLocalStorageOrNoop } from '@/stores/persist-storage';

export const ALL_BRANCH_STOCK_SCOPE_VALUE = '__all_branches__';

export type StockBranchScope = string;

interface StockBranchScopeState {
  scopesByClinicId: Record<string, StockBranchScope>;
  setStockBranchScope: (clinicId: string, scope: StockBranchScope) => void;
}

const STORAGE_KEY = 'stock-branch-scope';

export const useStockBranchScopeStore = create<StockBranchScopeState>()(
  persist(
    (set) => ({
      scopesByClinicId: {},
      setStockBranchScope: (clinicId, scope) =>
        set((state) => ({
          scopesByClinicId: {
            ...state.scopesByClinicId,
            [clinicId]: scope
          }
        }))
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(createLocalStorageOrNoop)
    }
  )
);
