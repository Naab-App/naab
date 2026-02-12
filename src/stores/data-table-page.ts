import { create } from 'zustand';

interface DataTablePageState {
  mountCount: number;
  register: () => void;
  unregister: () => void;
}

export const useDataTablePageStore = create<DataTablePageState>()((set) => ({
  mountCount: 0,
  register: () =>
    set((state) => ({ mountCount: state.mountCount + 1 })),
  unregister: () =>
    set((state) => ({ mountCount: Math.max(0, state.mountCount - 1) }))
}));
