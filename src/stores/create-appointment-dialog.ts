import { create } from 'zustand';

export type CreateAppointmentDialogPatient = {
  id: string;
  firstName: string;
  lastName: string;
  customId?: string | null;
  photoUrl?: string | null;
  primaryDentistId?: string | null;
  organizationId?: string;
};

export type AppointmentEditData = {
  id: string;
  patientId: string;
  dentistId: string;
  startTime: string;
  endTime: string;
  treatmentPlanId?: string | null;
};

export type CreateAppointmentDialogOpenOptions = {
  date?: Date;
  hour?: number;
  minute?: number;
  patientId?: string;
  patient?: CreateAppointmentDialogPatient;
  dentistId?: string;
  treatmentPlanId?: string;
  editData?: AppointmentEditData;
};

interface CreateAppointmentDialogState {
  isOpen: boolean;
  openOptions: CreateAppointmentDialogOpenOptions | null;
  isEditMode: boolean;
  open: (options?: CreateAppointmentDialogOpenOptions) => void;
  close: () => void;
}

export const useCreateAppointmentDialogStore =
  create<CreateAppointmentDialogState>()((set) => ({
    isOpen: false,
    openOptions: null,
    isEditMode: false,
    open: (options) =>
      set({
        isOpen: true,
        openOptions: options ?? null,
        isEditMode: !!options?.editData
      }),
    close: () =>
      set({
        isOpen: false,
        openOptions: null,
        isEditMode: false
      })
  }));
