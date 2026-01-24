import { create } from 'zustand';

export type AddTreatmentPlanDialogPatient = {
  id: string;
  firstName: string;
  lastName: string;
  customId?: string | null;
  photoUrl?: string | null;
  primaryDentistId?: string | null;
  organizationId?: string;
};

export type AddTreatmentPlanDialogOpenOptions = {
  patientId?: string;
  patient?: AddTreatmentPlanDialogPatient;
  dentistId?: string;
  isFromKeyboardShortcut?: boolean;
};

interface AddTreatmentPlanDialogState {
  isOpen: boolean;
  openOptions: AddTreatmentPlanDialogOpenOptions | null;
  isFromKeyboardShortcut: boolean;
  open: (options?: AddTreatmentPlanDialogOpenOptions) => void;
  close: () => void;
}

export const useAddTreatmentPlanDialogStore =
  create<AddTreatmentPlanDialogState>()((set) => ({
    isOpen: false,
    openOptions: null,
    isFromKeyboardShortcut: false,
    open: (options) =>
      set({
        isOpen: true,
        openOptions: options ?? null,
        isFromKeyboardShortcut: options?.isFromKeyboardShortcut ?? false
      }),
    close: () =>
      set({
        isOpen: false,
        openOptions: null,
        isFromKeyboardShortcut: false
      })
  }));
