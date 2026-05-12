import type { CalendarEvent } from '@/@types/common/big-calendar';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { PatientGender } from '@naab/shared/clinical';
import { create } from 'zustand';

export interface CreateVisitDialogPatient {
  id: string;
  fullName: string;
  customId?: string | null;
  photoUrl?: string | null;
  primaryDentistId?: string | null;
  organizationId?: string;
}

export interface VisitEditData {
  id: string;
  patientId: string;
  dentistId: string;
  startTime: string;
  endTime: string;
}

export interface CreateVisitDialogOpenOptions {
  date?: Date;
  hour?: number;
  minute?: number;
  endDate?: Date;
  patientId?: string;
  patient?: CreateVisitDialogPatient;
  dentistId?: string;
  editData?: VisitEditData;
}

export type VisitStatus =
  | 'draft'
  | 'scheduled'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'late';

export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';

export type InvoiceStatus = 'pending' | 'partial' | 'paid';

export interface VisitDetails extends CalendarEvent {
  reservationId: string;
  title?: string;
  status: VisitStatus;
  notes?: string;
  treatment?: string;
  billId?: string;
  billAmount?: number;
  paymentStatus?: PaymentStatus;
  patientPhone?: string;
  patientEmail?: string;
  patientAge?: number;
  patientBirthDate?: string;
  patientGender?: PatientGender;
  patientAddress?: string;
  invoiceId?: string;
  invoiceStatus?: InvoiceStatus;
}

export interface PaymentDialogPayload {
  invoice: InvoiceListItem;
  defaultStep?: number;
  source?: 'sales' | 'visits';
  visitDetails?: VisitDetails | null;
}

export interface CommandPaletteOpenOptions {
  initialQuery?: string;
}

export interface SendSmsDialogRecipient {
  patientId: string;
  patientName: string;
  patientPhone: string;
  patientPhoneRaw?: string;
}

export interface SendSmsDialogPayload extends SendSmsDialogRecipient {
  defaultMessage?: string;
  recipients?: SendSmsDialogRecipient[];
}

export type DialogId =
  | 'commandPalette'
  | 'keyboardShortcuts'
  | 'mobileSidebar'
  | 'createVisit'
  | 'visitDetails'
  | 'payment'
  | 'navigateToVisit'
  | 'sendSms'
  | 'addPatient';

export interface DialogPayloads {
  commandPalette: CommandPaletteOpenOptions | undefined;
  keyboardShortcuts: undefined;
  mobileSidebar: undefined;
  createVisit: CreateVisitDialogOpenOptions | undefined;
  visitDetails: VisitDetails;
  payment: PaymentDialogPayload;
  navigateToVisit: CalendarEvent;
  sendSms: SendSmsDialogPayload;
  addPatient: undefined;
}

export interface DialogExtras {
  createVisit: { isEditMode: boolean };
  payment: {
    defaultStep: number;
    source: 'sales' | 'visits';
    visitDetails: VisitDetails | null;
  };
}

export interface DialogSubmitHandler {
  id: string;
  priority: number;
  onSubmit: () => void;
  isDisabled?: () => boolean;
}

interface DialogEntry<T extends DialogId = DialogId> {
  payload: DialogPayloads[T];
  extras?: T extends keyof DialogExtras ? DialogExtras[T] : undefined;
}

interface DialogsState {
  openDialogs: Map<DialogId, DialogEntry>;
  registeredDialogs: Map<string, () => void>;
  submitHandlers: Map<string, DialogSubmitHandler>;
  isEnterPressed: boolean;
  activeToastLayerId: string | null;
  toastLayerSequence: number;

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

function getOpenLayerCount(state: DialogsState): number {
  return state.openDialogs.size + state.registeredDialogs.size;
}

const getDefaultExtras = <T extends keyof DialogExtras>(
  id: T
): DialogExtras[T] | undefined => {
  switch (id) {
    case 'createVisit':
      return { isEditMode: false } as DialogExtras[T];
    case 'payment':
      return {
        defaultStep: 0,
        source: 'sales',
        visitDetails: null
      } as DialogExtras[T];
    default:
      return undefined;
  }
};

export const useDialogsStore = create<DialogsState>()((set, get) => ({
  openDialogs: new Map(),
  registeredDialogs: new Map(),
  submitHandlers: new Map(),
  isEnterPressed: false,
  activeToastLayerId: null,
  toastLayerSequence: 0,

  open: <T extends DialogId>(id: T, payload?: DialogPayloads[T]) => {
    set((state) => {
      const previousOpenLayerCount = getOpenLayerCount(state);
      const next = new Map(state.openDialogs);
      const existingEntry = next.get(id);
      let extras = existingEntry?.extras;

      if (id === 'createVisit') {
        const opts = payload as CreateVisitDialogOpenOptions | undefined;
        extras = { isEditMode: !!opts?.editData };
      } else if (id === 'payment') {
        const opts = payload as PaymentDialogPayload | undefined;
        const shouldOpenOnSuccessStep = opts?.invoice?.status === 'paid';
        extras = {
          defaultStep: opts?.defaultStep ?? (shouldOpenOnSuccessStep ? 2 : 0),
          source: opts?.source ?? 'sales',
          visitDetails: opts?.visitDetails ?? null
        };
      } else if (!extras) {
        extras = getDefaultExtras(id as keyof DialogExtras);
      }

      next.set(id, {
        payload: payload as DialogPayloads[DialogId],
        extras
      });

      const nextOpenLayerCount = next.size + state.registeredDialogs.size;
      const isFirstOpenDialog =
        previousOpenLayerCount === 0 && nextOpenLayerCount > 0;
      const nextToastLayerSequence = isFirstOpenDialog
        ? state.toastLayerSequence + 1
        : state.toastLayerSequence;

      return {
        openDialogs: next,
        toastLayerSequence: nextToastLayerSequence,
        activeToastLayerId: isFirstOpenDialog
          ? `dialog-layer-${nextToastLayerSequence}`
          : state.activeToastLayerId
      };
    });
  },

  close: (id: DialogId) => {
    set((state) => {
      if (!state.openDialogs.has(id)) return state;
      const previousOpenLayerCount = getOpenLayerCount(state);
      const next = new Map(state.openDialogs);
      next.delete(id);
      const nextOpenLayerCount = next.size + state.registeredDialogs.size;

      return {
        openDialogs: next,
        activeToastLayerId:
          previousOpenLayerCount > 0 && nextOpenLayerCount === 0
            ? null
            : state.activeToastLayerId
      };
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
    const { openDialogs, registeredDialogs } = get();
    if (openDialogs.size === 0 && registeredDialogs.size === 0) {
      return;
    }

    for (const closeCallback of Array.from(registeredDialogs.values())) {
      closeCallback();
    }

    set((state) => {
      if (state.openDialogs.size === 0) {
        return state;
      }

      return {
        openDialogs: new Map<DialogId, DialogEntry>(),
        activeToastLayerId:
          state.registeredDialogs.size === 0 ? null : state.activeToastLayerId
      };
    });
  },

  isOpen: (id: DialogId) => get().openDialogs.has(id),

  hasOpenDialogs: () => getOpenLayerCount(get()) > 0,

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
      const currentCloseCallback = state.registeredDialogs.get(id);
      if (currentCloseCallback === closeCallback) {
        return state;
      }
      const previousOpenLayerCount = getOpenLayerCount(state);
      const next = new Map(state.registeredDialogs);
      next.set(id, closeCallback);
      const nextOpenLayerCount = state.openDialogs.size + next.size;
      const isFirstOpenDialog =
        previousOpenLayerCount === 0 && nextOpenLayerCount > 0;
      const nextToastLayerSequence = isFirstOpenDialog
        ? state.toastLayerSequence + 1
        : state.toastLayerSequence;

      return {
        registeredDialogs: next,
        toastLayerSequence: nextToastLayerSequence,
        activeToastLayerId: isFirstOpenDialog
          ? `dialog-layer-${nextToastLayerSequence}`
          : state.activeToastLayerId
      };
    });
  },

  unregisterDialog: (id: string) => {
    set((state) => {
      if (!state.registeredDialogs.has(id)) {
        return state;
      }

      const previousOpenLayerCount = getOpenLayerCount(state);
      const next = new Map(state.registeredDialogs);
      next.delete(id);
      const nextOpenLayerCount = state.openDialogs.size + next.size;

      return {
        registeredDialogs: next,
        activeToastLayerId:
          previousOpenLayerCount > 0 && nextOpenLayerCount === 0
            ? null
            : state.activeToastLayerId
      };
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
