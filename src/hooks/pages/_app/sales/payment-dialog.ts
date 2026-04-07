import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import { resolveDentistCommissionRate } from '@/api/common/financial-context';
import type { DentistContext } from '@/api/invoices/cache-utils';
import type {
  AddInvoicePaymentRequest,
  InvoiceListItem,
  InvoicePersonSummary,
  InvoiceResponse
} from '@/api/invoices/types';
import type { QueryClient } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { VisitDetails } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { parseNumeric } from '@/utils/common/currency';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { previewPaymentReceipt } from '@/utils/pages/sales';

export interface Visit {
  id: string;
  title: string | null | undefined;
  startTime: Date | string | null;
  dentistName?: string | null;
}

export interface InvoiceTreatment {
  id: string;
  treatmentName: string;
  toothNumber: number;
  effectivePrice: number;
}

export interface BillItem {
  id: string;
  name: string;
  count: number;
  amount: number;
  icon: string;
}

export type PaymentMethod = 'cash' | 'credit_card' | null;

export interface PaymentResult {
  amountPaid: number;
  amountReceived: number;
  changeMoney: number;
  paymentMethod: PaymentMethod;
  paidAt: Date;
}

export interface PaymentDialogState {
  isOpen: boolean;
  invoice: InvoiceListItem | null;
  selectedPatientId: string;
  visits: Visit[];
  totalDurationMinutes: number;
  notes: string;
  showDetails: boolean;
  paymentMethod: PaymentMethod;
  cashAmount: string;
  isPaymentComplete: boolean;
  paymentResult: PaymentResult | null;
}

export type UsePaymentDialogHook = ReturnType<typeof usePaymentDialog>;

type InvoiceParty =
  | InvoicePersonSummary
  | NonNullable<InvoiceListItem['patient']>;

function extractDentistContext(
  invoice: InvoiceListItem | InvoiceResponse | null,
  myDentistId: string | null,
  queryClient: QueryClient
): DentistContext | undefined {
  if (!invoice || !myDentistId) return undefined;

  const visit = invoice.visit;

  const invoiceDentistId = visit?.dentistId ?? null;
  let commissionRate: number | null =
    visit?.commissionRate !== undefined && visit?.commissionRate !== null
      ? visit.commissionRate
      : null;

  if (invoiceDentistId && commissionRate === null) {
    commissionRate = resolveDentistCommissionRate(
      queryClient,
      invoiceDentistId,
      null
    );
  }

  if (!invoiceDentistId) return undefined;

  return {
    myDentistId,
    invoiceDentistId,
    commissionRate: commissionRate ?? 0
  };
}

let salesPaymentPrefetchRequestVersion = 0;

function isPrintablePayment(payment: {
  sourceType?: string;
  isReadOnly?: boolean;
}) {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export function prefetchInvoiceForPaymentDialogs(
  queryClient: QueryClient,
  invoiceId: string
): void {
  if (!invoiceId) {
    return;
  }

  void queryClient.prefetchQuery({
    queryKey: api.invoices.keys.detail(invoiceId),
    queryFn: () => api.invoices.functions.getInvoice(invoiceId),
    staleTime: 0
  });
}

export function prefetchInvoiceThenOpenPaymentDialogForSales(
  queryClient: QueryClient,
  invoiceData: InvoiceListItem
): void {
  const openWithInvoice = (invoiceForDialog: InvoiceListItem) => {
    const shouldOpenOnSuccessStep = invoiceForDialog.status === 'paid';
    useDialogsStore.getState().open('payment', {
      invoice: invoiceForDialog,
      defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
      source: 'sales',
      visitDetails: null
    });
  };

  void (async () => {
    const requestVersion = ++salesPaymentPrefetchRequestVersion;
    try {
      const freshInvoice = await queryClient.fetchQuery({
        queryKey: api.invoices.keys.detail(invoiceData.id),
        queryFn: () => api.invoices.functions.getInvoice(invoiceData.id),
        staleTime: 0
      });
      if (salesPaymentPrefetchRequestVersion !== requestVersion) {
        return;
      }
      openWithInvoice(freshInvoice as InvoiceListItem);
    } catch {
      if (salesPaymentPrefetchRequestVersion !== requestVersion) {
        return;
      }
      openWithInvoice(invoiceData);
    }
  })();
}

export function usePaymentDialog() {
  const queryClient = useQueryClient();
  const permissions = usePermissions();
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const setExtrasFn = useDialogsStore((state) => state.setExtras);
  const isOpen = useDialogsStore((state) => state.isOpen('payment'));
  const paymentData = useDialogsStore((state) => state.getData('payment'));
  const extras = useDialogsStore((state) => state.getExtras('payment'));
  const invoice = paymentData?.invoice ?? null;
  const defaultStep = extras?.defaultStep ?? 0;
  const source = extras?.source ?? 'sales';
  const visitDetails = extras?.visitDetails ?? null;
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [showDetails, setShowDetails] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [cashAmount, setCashAmount] = useState<string>('');
  const [cashAmountReplaceSessionId, setCashAmountReplaceSessionId] =
    useState(0);
  const cashAmountRef = useRef<string>('');
  const lastInvoiceIdRef = useRef<string | null>(null);
  const pendingPaymentPromiseRef = useRef<Promise<boolean> | null>(null);
  const pendingPaymentInvoiceIdRef = useRef<string | null>(null);
  const [isPaymentComplete, setIsPaymentComplete] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(
    null
  );

  const addPaymentMutation = api.invoices.hooks.useAddInvoicePayment();

  const shouldFetchInvoiceDetail = isOpen && !!invoice?.id;
  const invoiceDetailQuery = api.invoices.hooks.useGetInvoice(
    invoice?.id ?? '',
    {
      enabled: shouldFetchInvoiceDetail,
      staleTime: 0,
      refetchOnMount: 'always'
    }
  );
  const invoiceSnapshot = invoiceDetailQuery.data ?? invoice;
  const isInvoiceLoading =
    shouldFetchInvoiceDetail && invoiceDetailQuery.isPending;

  const openDialog = useCallback(
    (invoiceData: InvoiceListItem) => {
      prefetchInvoiceThenOpenPaymentDialogForSales(queryClient, invoiceData);
    },
    [queryClient]
  );

  const closeDialog = () => {
    closeFn('payment');
  };

  const updateVisitDetails = (notes: string) => {
    if (!visitDetails) return;
    setExtrasFn('payment', {
      visitDetails: {
        ...visitDetails,
        notes
      }
    });
  };

  const handleBackToVisitDetails = () => {
    if (!visitDetails) {
      closeDialog();

      return;
    }
    closeDialog();
    openFn('visitDetails', visitDetails as VisitDetails);
  };

  useEffect(() => {
    if (!isOpen || !invoice) {
      lastInvoiceIdRef.current = null;

      return;
    }
    if (lastInvoiceIdRef.current === invoice.id) {
      return;
    }
    lastInvoiceIdRef.current = invoice.id;
    const shouldOpenOnSuccessStep = invoice.status === 'paid';
    setSelectedPatientId(invoice.patientId);
    setNotes('');
    setShowDetails(false);
    setPaymentMethod(null);
    cashAmountRef.current = '';
    setCashAmount('');
    setCashAmountReplaceSessionId(0);
    setIsPaymentComplete(shouldOpenOnSuccessStep);
    setPaymentResult(null);
  }, [invoice, isOpen]);

  const buildPaymentPayload = (): null | {
    invoiceId: string;
    body: AddInvoicePaymentRequest;
    result: PaymentResult;
  } => {
    if (isInvoiceLoading) {
      return null;
    }

    if (!invoice) return null;

    const now = new Date();
    const currentCashAmount = cashAmountRef.current;
    const parsed = parseFloat(currentCashAmount);
    const amountReceived =
      currentCashAmount === '' || Number.isNaN(parsed) ? amountDue : parsed;
    const amountPaid = Math.min(
      amountReceived > 0 ? amountReceived : amountDue,
      amountDue
    );
    const changeMoney = Math.max(0, amountReceived - amountDue);
    const paymentMethodToSend: NonNullable<
      AddInvoicePaymentRequest['paymentMethod']
    > = paymentMethod === 'credit_card' ? 'credit_card' : 'cash';
    const amountToSend = amountPaid.toFixed(2);

    const body: AddInvoicePaymentRequest = {
      amount: amountToSend as unknown as AddInvoicePaymentRequest['amount'],
      paymentMethod: paymentMethodToSend,
      notes: notes || undefined,
      receivedAt: now.toISOString()
    };

    const result: PaymentResult = {
      amountPaid,
      amountReceived,
      changeMoney,
      paymentMethod,
      paidAt: now
    };

    return {
      invoiceId: invoice.id,
      body,
      result
    };
  };

  const handlePayOptimistic = (): boolean => {
    const payload = buildPaymentPayload();
    if (!payload) return false;

    if (
      pendingPaymentInvoiceIdRef.current === payload.invoiceId &&
      pendingPaymentPromiseRef.current
    ) {
      return true;
    }

    setPaymentResult(payload.result);
    setIsPaymentComplete(true);

    pendingPaymentInvoiceIdRef.current = payload.invoiceId;

    const dentistContext = extractDentistContext(
      invoiceSnapshot,
      permissions.dentistId,
      queryClient
    );

    const paymentPromise = addPaymentMutation
      .mutateAsync({
        invoiceId: payload.invoiceId,
        body: payload.body,
        dentistContext
      })
      .then(() => {
        api.notifications.cacheUtils.refetchNotifications(queryClient);

        return true;
      })
      .catch((error) => {
        console.error('Failed to add payment:', error);
        toast.error(getApiErrorMessage(error));

        return false;
      });

    pendingPaymentPromiseRef.current = paymentPromise;
    paymentPromise.finally(() => {
      if (pendingPaymentPromiseRef.current === paymentPromise) {
        pendingPaymentPromiseRef.current = null;
        pendingPaymentInvoiceIdRef.current = null;
      }
    });

    return true;
  };

  const handlePay = async (): Promise<boolean> => {
    const payload = buildPaymentPayload();
    if (!payload) return false;

    const dentistContext = extractDentistContext(
      invoiceSnapshot,
      permissions.dentistId,
      queryClient
    );

    try {
      await addPaymentMutation.mutateAsync({
        invoiceId: payload.invoiceId,
        body: payload.body,
        dentistContext
      });
      api.notifications.cacheUtils.refetchNotifications(queryClient);
    } catch (error) {
      console.error('Failed to add payment:', error);

      return false;
    }

    setPaymentResult(payload.result);
    setIsPaymentComplete(true);

    return true;
  };

  const handleBackToCalendar = () => {
    closeDialog();
  };

  const handlePrintReceipt = async () => {
    if (!invoice) return;

    if (
      pendingPaymentInvoiceIdRef.current === invoice.id &&
      pendingPaymentPromiseRef.current
    ) {
      const paymentSucceeded = await pendingPaymentPromiseRef.current;
      if (!paymentSucceeded) {
        return;
      }
    }

    try {
      await previewPaymentReceipt({
        invoice,
        queryClient,
        paymentHint: paymentResult
          ? {
              paidAt: paymentResult.paidAt,
              amountPaid: paymentResult.amountPaid,
              amountReceived: paymentResult.amountReceived,
              changeMoney: paymentResult.changeMoney,
              paymentMethod: paymentResult.paymentMethod
            }
          : undefined
      });
    } catch (error) {
      console.error('Failed to preview payment receipt PDF:', error);
    }
  };

  const toggleShowDetails = () => {
    setShowDetails(!showDetails);
  };

  const subtotal = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.totalAmount)
    : 0;
  const discount = 0;
  const total = Math.max(0, subtotal - discount);
  const paidAmount = invoiceSnapshot
    ? parseNumeric(invoiceSnapshot.paidAmount)
    : 0;
  const remainingAmount = invoiceSnapshot
    ? Math.max(
        0,
        invoiceSnapshot.balance === null ||
          invoiceSnapshot.balance === undefined
          ? total - paidAmount
          : parseNumeric(invoiceSnapshot.balance)
      )
    : 0;
  const amountDue = invoiceSnapshot?.status === 'paid' ? 0 : remainingAmount;
  const totalPaidAmount = Math.min(
    total,
    paidAmount + (paymentResult?.amountPaid ?? 0)
  );

  const selectCashPayment = useCallback(() => {
    const amount = amountDue.toFixed(2);
    cashAmountRef.current = amount;
    setCashAmount(amount);
    setPaymentMethod('cash');
    setCashAmountReplaceSessionId((s) => s + 1);
  }, [amountDue]);

  const selectCreditCardPayment = () => {
    setPaymentMethod('credit_card');
  };

  const clearPaymentMethod = () => {
    setPaymentMethod(null);
    cashAmountRef.current = '';
    setCashAmount('');
  };

  const setQuickAmount = (amount: number) => {
    const amountStr = amount.toFixed(2);
    cashAmountRef.current = amountStr;
    setCashAmount(amountStr);
  };

  const derivedPaymentResult = useMemo((): PaymentResult | null => {
    if (paymentResult) {
      return paymentResult;
    }

    if (!invoiceSnapshot || invoiceSnapshot.status !== 'paid') {
      return null;
    }

    const payments =
      invoiceDetailQuery.data?.payments?.filter(isPrintablePayment) ?? [];
    const latestPayment = payments.reduce<null | { receivedAt: string }>(
      (latest, current) => {
        if (!latest) return current;

        return new Date(current.receivedAt).getTime() >
          new Date(latest.receivedAt).getTime()
          ? current
          : latest;
      },
      null
    );

    const paidAt = latestPayment
      ? new Date(latestPayment.receivedAt)
      : new Date(invoiceSnapshot.updatedAt);

    return {
      amountPaid: paidAmount,
      amountReceived: paidAmount,
      changeMoney: 0,
      paymentMethod: null,
      paidAt
    };
  }, [
    invoiceSnapshot,
    invoiceDetailQuery.data?.payments,
    paidAmount,
    paymentResult
  ]);

  const setCashAmountWithRef = (value: string) => {
    cashAmountRef.current = value;
    setCashAmount(value);
  };

  const visits: Visit[] = useMemo(() => {
    interface RawVisit {
      id: string;
      title?: string | null;
      startTime: string;
      dentistName?: string | null;
    }

    const invoiceRecord = invoice as Record<string, unknown> | null;
    const detailRecord = invoiceDetailQuery.data as
      | Record<string, unknown>
      | undefined;

    const passedVisits = (invoiceRecord?.visits ?? []) as RawVisit[];
    const fetchedVisits = (detailRecord?.visits ?? []) as RawVisit[];

    const sourceVisits =
      detailRecord !== undefined
        ? fetchedVisits
        : passedVisits.length > 0
          ? passedVisits
          : fetchedVisits;

    return sourceVisits.map((visit) => ({
      id: visit.id,
      title: visit.title,
      startTime: visit.startTime,
      dentistName: visit.dentistName
    }));
  }, [invoice, invoiceDetailQuery.data]);

  const treatments: InvoiceTreatment[] = useMemo(() => {
    interface RawTreatment {
      id: string;
      treatmentName: string;
      toothNumber: number;
      effectivePrice: number | string | null | undefined;
    }
    const invoiceRecord = invoice as Record<string, unknown> | null;
    const detailRecord = invoiceDetailQuery.data as
      | Record<string, unknown>
      | undefined;
    const passedTreatments = (invoiceRecord?.treatments ??
      []) as RawTreatment[];
    const fetchedTreatments = (detailRecord?.treatments ??
      []) as RawTreatment[];
    const sourceTreatments =
      detailRecord !== undefined
        ? fetchedTreatments
        : passedTreatments.length > 0
          ? passedTreatments
          : fetchedTreatments;

    return sourceTreatments.map((t) => ({
      id: t.id,
      treatmentName: t.treatmentName,
      toothNumber: t.toothNumber,
      effectivePrice: parseNumeric(t.effectivePrice)
    }));
  }, [invoice, invoiceDetailQuery.data]);

  const invoiceWithDuration = invoice as
    | (InvoiceListItem & { totalDurationMinutes?: number | null })
    | null;
  const invoiceDetailWithDuration = invoiceDetailQuery.data as
    | { totalDurationMinutes?: number | null }
    | undefined;
  const totalDurationMinutes =
    invoiceDetailWithDuration?.totalDurationMinutes ??
    invoiceWithDuration?.totalDurationMinutes ??
    0;

  const invoicePatient: InvoiceParty | null =
    invoiceDetailQuery.data?.patient ?? invoice?.patient ?? null;
  const billingPatient: InvoiceParty | null =
    invoiceDetailQuery.data?.billingPatient ??
    invoice?.billingPatient ??
    invoicePatient;
  const isBillingToFamilyHead = Boolean(
    billingPatient?.id &&
    invoicePatient?.id &&
    billingPatient.id !== invoicePatient.id
  );

  return {
    isOpen,
    invoice: (invoiceDetailQuery.data as InvoiceListItem | null) ?? invoice,
    invoicePatient,
    billingPatient,
    billToName: billingPatient?.fullName ?? '-',
    invoicePatientName: invoicePatient?.fullName ?? '-',
    isBillingToFamilyHead,
    source,
    visitDetails,
    selectedPatientId,
    setSelectedPatientId,
    visits,
    treatments,
    totalDurationMinutes,
    notes,
    setNotes,
    showDetails,
    subtotal,
    discount,
    total,
    paidAmount,
    totalPaidAmount,
    amountDue,
    paymentMethod,
    cashAmount,
    cashAmountReplaceSessionId,
    setCashAmount: setCashAmountWithRef,
    isPaymentComplete,
    isPaymentPending: addPaymentMutation.isPending,
    isInvoiceLoading,
    paymentResult: derivedPaymentResult,
    defaultStep,
    openDialog,
    closeDialog,
    updateVisitDetails,
    handleBackToVisitDetails,
    toggleShowDetails,
    selectCashPayment,
    selectCreditCardPayment,
    clearPaymentMethod,
    setQuickAmount,
    handlePay,
    handlePayOptimistic,
    handleBackToCalendar,
    handlePrintReceipt
  };
}
