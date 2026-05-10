import type { ExternalToast, ToastT } from 'sonner-original';
import { useDialogsStore } from '@/stores/dialogs/store';

type SonnerToast = typeof import('sonner-original').toast;
type ToastMessage = Parameters<SonnerToast>[0];
type ToastData = ExternalToast | undefined;
type ToastId = NonNullable<ExternalToast['id']>;
type PromiseToastData = Parameters<SonnerToast['promise']>[1];

type RoutedToast = SonnerToast & {
  defaultLayer: SonnerToast;
};

let sonnerToastPromise: Promise<SonnerToast> | null = null;
let fallbackToastId = 0;

function loadSonnerToast(): Promise<SonnerToast> {
  sonnerToastPromise ??= import('sonner-original').then(
    (module) => module.toast
  );

  return sonnerToastPromise;
}

function nextToastId(): ToastId {
  fallbackToastId += 1;

  return `deferred-toast-${fallbackToastId}`;
}

function ensureToastId(data: ToastData): { data: ExternalToast; id: ToastId } {
  const id = data?.id ?? nextToastId();

  return {
    id,
    data: {
      ...data,
      id
    }
  };
}

function withDialogToasterId<T extends { toasterId?: string } | undefined>(
  data: T
) {
  const activeToastLayerId = useDialogsStore.getState().activeToastLayerId;

  if (data?.toasterId || !activeToastLayerId) {
    return data;
  }

  return {
    ...data,
    toasterId: activeToastLayerId
  } as T;
}

function callToast(
  method: keyof SonnerToast | null,
  message: ToastMessage,
  data?: ToastData,
  routeToDialogLayer = true
): ToastId {
  const normalized = ensureToastId(
    routeToDialogLayer ? withDialogToasterId(data) : data
  );

  void loadSonnerToast().then((sonnerToast) => {
    if (method && typeof sonnerToast[method] === 'function') {
      (
        sonnerToast[method] as (
          message: ToastMessage,
          data?: ExternalToast
        ) => unknown
      )(message, normalized.data);

      return;
    }

    sonnerToast(message, normalized.data);
  });

  return normalized.id;
}

function createToast(routeToDialogLayer: boolean): SonnerToast {
  const toastFn = ((message: ToastMessage, data?: ToastData) =>
    callToast(null, message, data, routeToDialogLayer)) as SonnerToast;

  toastFn.success = (message, data) =>
    callToast('success', message, data, routeToDialogLayer);
  toastFn.info = (message, data) =>
    callToast('info', message, data, routeToDialogLayer);
  toastFn.warning = (message, data) =>
    callToast('warning', message, data, routeToDialogLayer);
  toastFn.error = (message, data) =>
    callToast('error', message, data, routeToDialogLayer);
  toastFn.message = (message, data) =>
    callToast('message', message, data, routeToDialogLayer);
  toastFn.loading = (message, data) =>
    callToast('loading', message, data, routeToDialogLayer);
  toastFn.custom = (jsx, data) => {
    const normalized = ensureToastId(
      routeToDialogLayer ? withDialogToasterId(data) : data
    );

    void loadSonnerToast().then((sonnerToast) => {
      sonnerToast.custom(jsx, normalized.data);
    });

    return normalized.id;
  };
  toastFn.promise = ((promise, data?: PromiseToastData) => {
    void loadSonnerToast().then((sonnerToast) => {
      sonnerToast.promise(
        promise,
        routeToDialogLayer ? withDialogToasterId(data) : data
      );
    });

    return nextToastId();
  }) as SonnerToast['promise'];
  toastFn.dismiss = ((id) => {
    void loadSonnerToast().then((sonnerToast) => {
      sonnerToast.dismiss(id);
    });

    return id ?? '';
  }) as SonnerToast['dismiss'];
  toastFn.getHistory = () => [];
  toastFn.getToasts = () => [] as ToastT[];

  return toastFn;
}

export const toast = createToast(true) as RoutedToast;
toast.defaultLayer = createToast(false);
