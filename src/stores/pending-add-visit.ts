import { create } from 'zustand';

interface PendingAddVisitState {
  patientId: string | null;
  setPending: (patientId: string) => void;
  clearPending: (patientId: string) => void;
  consumePending: (patientId: string) => boolean;
}

export const usePendingAddVisitStore = create<PendingAddVisitState>()(
  (set, get) => ({
    patientId: null,
    setPending: (patientId) => set({ patientId }),
    clearPending: (patientId) =>
      set((state) =>
        state.patientId === patientId ? { patientId: null } : state
      ),
    consumePending: (patientId) => {
      const { patientId: pending } = get();
      if (pending === patientId) {
        set({ patientId: null });

        return true;
      }

      return false;
    }
  })
);
