import { create } from 'zustand';
import { setFieldIfChanged } from '@/stores/zustand-utils';

export const usePendingAddVisitStore = create<{
  patientId: string | null;
  setPending: (patientId: string) => void;
  consumePending: (patientId: string) => boolean;
}>()((set, get) => ({
  patientId: null,
  setPending: (patientId) => setFieldIfChanged(set, 'patientId', patientId),
  consumePending: (patientId) => {
    if (get().patientId !== patientId) return false;
    set({ patientId: null });
    return true;
  }
}));
