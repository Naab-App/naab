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

interface VisitEditData {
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

type VisitStatus =
  | 'draft'
  | 'scheduled'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'late';

type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid';

type InvoiceStatus = 'pending' | 'partial' | 'paid';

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

interface PaymentDialogPayload {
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

interface DialogExtras {
  createVisit: { isEditMode: boolean };
  payment: {
    defaultStep: number;
    source: 'sales' | 'visits';
    visitDetails: VisitDetails | null;
  };
}

interface DialogSubmitHandler {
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

function resolveDialogExtras(
  id: DialogId,
  payload: DialogPayloads[DialogId] | undefined,
  existingExtras: DialogEntry['extras']
): DialogEntry['extras'] {
  if (id === 'createVisit') {
    const opts = payload as CreateVisitDialogOpenOptions | undefined;

    return { isEditMode: !!opts?.editData };
  }

  if (id === 'payment') {
    const opts = payload as PaymentDialogPayload | undefined;
    const shouldOpenOnSuccessStep = opts?.invoice?.status === 'paid';

    return {
      defaultStep: opts?.defaultStep ?? (shouldOpenOnSuccessStep ? 2 : 0),
      source: opts?.source ?? 'sales',
      visitDetails: opts?.visitDetails ?? null
    };
  }

  return existingExtras;
}

type ToastLayerFields = Pick<
  DialogsState,
  'activeToastLayerId' | 'toastLayerSequence'
>;

function toastLayerTransition(
  state: DialogsState,
  previousCount: number,
  nextCount: number
): Partial<ToastLayerFields> {
  if (previousCount === 0 && nextCount > 0) {
    const toastLayerSequence = state.toastLayerSequence + 1;

    return {
      toastLayerSequence,
      activeToastLayerId: `dialog-layer-${toastLayerSequence}`
    };
  }

  if (previousCount > 0 && nextCount === 0) {
    return { activeToastLayerId: null };
  }

  return {};
}

function patchOpenDialogs(
  state: DialogsState,
  mutate: (map: Map<DialogId, DialogEntry>) => void
) {
  const previousCount = getOpenLayerCount(state);
  const openDialogs = new Map(state.openDialogs);
  mutate(openDialogs);

  return {
    openDialogs,
    ...toastLayerTransition(
      state,
      previousCount,
      openDialogs.size + state.registeredDialogs.size
    )
  };
}

function patchRegisteredDialogs(
  state: DialogsState,
  mutate: (map: Map<string, () => void>) => void
) {
  const previousCount = getOpenLayerCount(state);
  const registeredDialogs = new Map(state.registeredDialogs);
  mutate(registeredDialogs);

  return {
    registeredDialogs,
    ...toastLayerTransition(
      state,
      previousCount,
      state.openDialogs.size + registeredDialogs.size
    )
  };
}

function patchSubmitHandlers(
  state: DialogsState,
  mutate: (map: Map<string, DialogSubmitHandler>) => void
) {
  const submitHandlers = new Map(state.submitHandlers);
  mutate(submitHandlers);

  return { submitHandlers };
}

export const useDialogsStore = create<DialogsState>()((set, get) => ({
  openDialogs: new Map(),
  registeredDialogs: new Map(),
  submitHandlers: new Map(),
  isEnterPressed: false,
  activeToastLayerId: null,
  toastLayerSequence: 0,

  open: <T extends DialogId>(id: T, payload?: DialogPayloads[T]) => {
    set((state) =>
      patchOpenDialogs(state, (openDialogs) => {
        openDialogs.set(id, {
          payload: payload as DialogPayloads[DialogId],
          extras: resolveDialogExtras(id, payload, openDialogs.get(id)?.extras)
        });
      })
    );
  },

  close: (id: DialogId) => {
    set((state) => {
      if (!state.openDialogs.has(id)) return state;

      return patchOpenDialogs(state, (openDialogs) => {
        openDialogs.delete(id);
      });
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

    for (const closeCallback of registeredDialogs.values()) {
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

  getData: <T extends DialogId>(id: T) =>
    get().openDialogs.get(id)?.payload as DialogPayloads[T] | undefined,

  getExtras: <T extends keyof DialogExtras>(id: T) =>
    get().openDialogs.get(id)?.extras as DialogExtras[T] | undefined,

  setExtras: <T extends keyof DialogExtras>(
    id: T,
    extras: Partial<DialogExtras[T]>
  ) => {
    set((state) => {
      const entry = state.openDialogs.get(id);
      if (!entry) return state;

      const openDialogs = new Map(state.openDialogs);
      openDialogs.set(id, {
        ...entry,
        extras: { ...entry.extras, ...extras } as DialogExtras[T]
      });

      return { openDialogs };
    });
  },

  registerDialog: (id: string, closeCallback: () => void) => {
    set((state) => {
      if (state.registeredDialogs.get(id) === closeCallback) {
        return state;
      }

      return patchRegisteredDialogs(state, (registeredDialogs) => {
        registeredDialogs.set(id, closeCallback);
      });
    });
  },

  unregisterDialog: (id: string) => {
    set((state) => {
      if (!state.registeredDialogs.has(id)) {
        return state;
      }

      return patchRegisteredDialogs(state, (registeredDialogs) => {
        registeredDialogs.delete(id);
      });
    });
  },

  registerSubmit: (handler: DialogSubmitHandler) => {
    set((state) =>
      patchSubmitHandlers(state, (submitHandlers) => {
        submitHandlers.set(handler.id, handler);
      })
    );
  },

  unregisterSubmit: (id: string) => {
    set((state) => {
      if (!state.submitHandlers.has(id)) return state;

      return patchSubmitHandlers(state, (submitHandlers) => {
        submitHandlers.delete(id);
      });
    });
  },

  getTopSubmitHandler: () => {
    let topHandler: DialogSubmitHandler | undefined;

    for (const handler of get().submitHandlers.values()) {
      if (!topHandler || handler.priority > topHandler.priority) {
        topHandler = handler;
      }
    }

    return topHandler;
  },

  triggerTopSubmit: () => {
    const topHandler = get().getTopSubmitHandler();
    if (!topHandler || topHandler.isDisabled?.()) {
      return false;
    }

    topHandler.onSubmit();

    return true;
  },

  setEnterPressed: (pressed: boolean) => set({ isEnterPressed: pressed })
}));
