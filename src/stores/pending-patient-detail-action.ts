import { create } from 'zustand';

interface PendingPatientDetailActionState {
  uploadPatientId: string | null;
  setPendingUpload: (patientId: string) => void;
  consumePendingUpload: (patientId: string) => boolean;
}

export const usePendingPatientDetailActionStore =
  create<PendingPatientDetailActionState>()((set, get) => ({
    uploadPatientId: null,
    setPendingUpload: (patientId) =>
      set((state) =>
        state.uploadPatientId === patientId
          ? state
          : { uploadPatientId: patientId }
      ),
    consumePendingUpload: (patientId) => {
      const { uploadPatientId } = get();
      if (uploadPatientId === patientId) {
        set({ uploadPatientId: null });

        return true;
      }

      return false;
    }
  }));
