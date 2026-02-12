import { create } from 'zustand';

interface TeethDiagramPageState {
  mountCount: number;
  register: () => void;
  unregister: () => void;
}

export const useTeethDiagramPageStore = create<TeethDiagramPageState>()(
  (set) => ({
    mountCount: 0,
    register: () =>
      set((state) => ({ mountCount: state.mountCount + 1 })),
    unregister: () =>
      set((state) => ({ mountCount: Math.max(0, state.mountCount - 1) }))
  })
);
