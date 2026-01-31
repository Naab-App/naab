import type {
  CalendarDoctor,
  CalendarEvent
} from '@/@types/common/big-calendar';
import type { InvoiceListItem } from '@/api/invoices/types';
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

export type AppointmentStatus =
  | 'registered'
  | 'confirmed'
  | 'cancelled'
  | 'completed';

export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';

export type InvoiceStatus =
  | 'draft'
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export interface AppointmentDetails extends CalendarEvent {
  reservationId: string;
  title?: string;
  status: AppointmentStatus;
  notes?: string;
  treatment?: string;
  billId?: string;
  billAmount?: number;
  paymentStatus?: PaymentStatus;
  patientPhone?: string;
  patientEmail?: string;
  patientAge?: number;
  patientBirthDate?: string;
  patientGender?: 'male' | 'female' | 'other';
  patientAddress?: string;
  invoiceId?: string;
  invoiceStatus?: InvoiceStatus;
}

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
};

export interface PaymentDialogPayload {
  invoice: InvoiceListItem;
  defaultStep?: number;
  source?: 'sales' | 'appointments';
  appointmentDetails?: AppointmentDetails | null;
}

export interface TransferAppointmentData {
  event: CalendarEvent;
  fromDoctor: CalendarDoctor;
  toDoctor: CalendarDoctor;
  newStartDate: Date;
  newEndDate: Date;
}

export type DialogId =
  | 'commandPalette'
  | 'keyboardShortcuts'
  | 'switchClinic'
  | 'mobileSidebar'
  | 'createAppointment'
  | 'appointmentDetails'
  | 'addTreatmentPlan'
  | 'payment'
  | 'navigateToAppointment'
  | 'transferAppointment';

export type DialogPayloads = {
  commandPalette: undefined;
  keyboardShortcuts: undefined;
  switchClinic: undefined;
  mobileSidebar: undefined;
  createAppointment: CreateAppointmentDialogOpenOptions | undefined;
  appointmentDetails: AppointmentDetails;
  addTreatmentPlan: AddTreatmentPlanDialogOpenOptions | undefined;
  payment: PaymentDialogPayload;
  navigateToAppointment: CalendarEvent;
  transferAppointment: TransferAppointmentData;
};

export type DialogExtras = {
  createAppointment: { isEditMode: boolean };
  payment: {
    defaultStep: number;
    source: 'sales' | 'appointments';
    appointmentDetails: AppointmentDetails | null;
  };
  transferAppointment: { isTransferring: boolean };
};

export type DialogSubmitHandler = {
  id: string;
  priority: number;
  onSubmit: () => void;
  isDisabled?: () => boolean;
};

interface DialogEntry<T extends DialogId = DialogId> {
  payload: DialogPayloads[T];
  extras?: T extends keyof DialogExtras ? DialogExtras[T] : undefined;
  closeCallback?: () => void;
}

interface DialogsState {
  openDialogs: Map<DialogId, DialogEntry>;
  submitHandlers: Map<string, DialogSubmitHandler>;
  isEnterPressed: boolean;

  open: <T extends DialogId>(id: T, payload?: DialogPayloads[T]) => void;
  close: (id: DialogId) => void;
  toggle: <T extends DialogId>(id: T, payload?: DialogPayloads[T]) => void;
  closeAll: () => void;
  isOpen: (id: DialogId) => boolean;
  hasOpenDialogs: () => boolean;
  getData: <T extends DialogId>(id: T) => DialogPayloads[T] | undefined;
  getExtras: <T extends keyof DialogExtras>(
    id: T
  ) => DialogExtras[T] | undefined;
  setExtras: <T extends keyof DialogExtras>(
    id: T,
    extras: Partial<DialogExtras[T]>
  ) => void;

  registerDialog: (id: string, closeCallback: () => void) => void;
  unregisterDialog: (id: string) => void;

  registerSubmit: (handler: DialogSubmitHandler) => void;
  unregisterSubmit: (id: string) => void;
  getTopSubmitHandler: () => DialogSubmitHandler | undefined;
  triggerTopSubmit: () => boolean;
  setEnterPressed: (pressed: boolean) => void;
}

const getDefaultExtras = <T extends keyof DialogExtras>(
  id: T
): DialogExtras[T] | undefined => {
  switch (id) {
    case 'createAppointment':
      return { isEditMode: false } as DialogExtras[T];
    case 'payment':
      return {
        defaultStep: 0,
        source: 'sales',
        appointmentDetails: null
      } as DialogExtras[T];
    case 'transferAppointment':
      return { isTransferring: false } as DialogExtras[T];
    default:
      return undefined;
  }
};

export const useDialogsStore = create<DialogsState>()((set, get) => ({
  openDialogs: new Map(),
  submitHandlers: new Map(),
  isEnterPressed: false,

  open: <T extends DialogId>(id: T, payload?: DialogPayloads[T]) => {
    set((state) => {
      const next = new Map(state.openDialogs);
      const existingEntry = next.get(id);
      let extras = existingEntry?.extras;

      if (id === 'createAppointment') {
        const opts = payload as CreateAppointmentDialogOpenOptions | undefined;
        extras = { isEditMode: !!opts?.editData };
      } else if (id === 'payment') {
        const opts = payload as PaymentDialogPayload | undefined;
        const shouldOpenOnSuccessStep = opts?.invoice?.status === 'paid';
        extras = {
          defaultStep: opts?.defaultStep ?? (shouldOpenOnSuccessStep ? 2 : 0),
          source: opts?.source ?? 'sales',
          appointmentDetails: opts?.appointmentDetails ?? null
        };
      } else if (id === 'transferAppointment') {
        extras = { isTransferring: false };
      } else if (!extras && id in getDefaultExtras) {
        extras = getDefaultExtras(id as keyof DialogExtras);
      }

      next.set(id, {
        payload: payload as DialogPayloads[DialogId],
        extras,
        closeCallback: existingEntry?.closeCallback
      });
      return { openDialogs: next };
    });
  },

  close: (id: DialogId) => {
    set((state) => {
      if (!state.openDialogs.has(id)) return state;
      const next = new Map(state.openDialogs);
      next.delete(id);
      return { openDialogs: next };
    });
  },

  toggle: <T extends DialogId>(id: T, payload?: DialogPayloads[T]) => {
    const { isOpen, open, close } = get();
    if (isOpen(id)) {
      close(id);
    } else {
      open(id, payload);
    }
  },

  closeAll: () => {
    const { openDialogs } = get();
    for (const entry of openDialogs.values()) {
      entry.closeCallback?.();
    }
  },

  isOpen: (id: DialogId) => get().openDialogs.has(id),

  hasOpenDialogs: () => get().openDialogs.size > 0,

  getData: <T extends DialogId>(id: T) => {
    const entry = get().openDialogs.get(id);
    return entry?.payload as DialogPayloads[T] | undefined;
  },

  getExtras: <T extends keyof DialogExtras>(id: T) => {
    const entry = get().openDialogs.get(id);
    return entry?.extras as DialogExtras[T] | undefined;
  },

  setExtras: <T extends keyof DialogExtras>(
    id: T,
    extras: Partial<DialogExtras[T]>
  ) => {
    set((state) => {
      const entry = state.openDialogs.get(id);
      if (!entry) return state;
      const next = new Map(state.openDialogs);
      next.set(id, {
        ...entry,
        extras: { ...entry.extras, ...extras } as DialogExtras[T]
      });
      return { openDialogs: next };
    });
  },

  registerDialog: (id: string, closeCallback: () => void) => {
    set((state) => {
      const dialogId = id as DialogId;
      const existingEntry = state.openDialogs.get(dialogId);
      if (existingEntry) {
        const next = new Map(state.openDialogs);
        next.set(dialogId, { ...existingEntry, closeCallback });
        return { openDialogs: next };
      }
      const next = new Map(state.openDialogs);
      next.set(dialogId, { payload: undefined as never, closeCallback });
      return { openDialogs: next };
    });
  },

  unregisterDialog: (id: string) => {
    set((state) => {
      const dialogId = id as DialogId;
      const entry = state.openDialogs.get(dialogId);
      if (!entry) return state;
      if (entry.closeCallback) {
        const next = new Map(state.openDialogs);
        const { closeCallback: _, ...rest } = entry;
        void _;
        next.set(dialogId, rest as DialogEntry);
        return { openDialogs: next };
      }
      return state;
    });
  },

  registerSubmit: (handler: DialogSubmitHandler) => {
    set((state) => {
      const next = new Map(state.submitHandlers);
      next.set(handler.id, handler);
      return { submitHandlers: next };
    });
  },

  unregisterSubmit: (id: string) => {
    set((state) => {
      if (!state.submitHandlers.has(id)) return state;
      const next = new Map(state.submitHandlers);
      next.delete(id);
      return { submitHandlers: next };
    });
  },

  getTopSubmitHandler: () => {
    const { submitHandlers } = get();
    if (submitHandlers.size === 0) return undefined;

    let topHandler: DialogSubmitHandler | undefined;
    let maxPriority = -Infinity;

    for (const handler of submitHandlers.values()) {
      if (handler.priority > maxPriority) {
        maxPriority = handler.priority;
        topHandler = handler;
      }
    }

    return topHandler;
  },

  triggerTopSubmit: () => {
    const topHandler = get().getTopSubmitHandler();
    if (!topHandler) return false;
    if (topHandler.isDisabled?.()) return false;

    topHandler.onSubmit();
    return true;
  },

  setEnterPressed: (pressed: boolean) => set({ isEnterPressed: pressed })
}));
