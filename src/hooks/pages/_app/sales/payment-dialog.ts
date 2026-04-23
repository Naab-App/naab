import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import type {
  AddInvoicePaymentRequest,
  InvoiceListItem,
  InvoicePersonSummary
} from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { fetchInvoiceDetails } from '@/lib/convex/imperative/fetch-invoice';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { toast } from 'sonner';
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

export type PaymentMethod = 'cash' | 'credit_card' | null;

export interface PaymentResult {
  amountPaid: number;
  amountReceived: number;
  changeMoney: number;
  paymentMethod: PaymentMethod;
  paidAt: Date;
}

export type UsePaymentDialogHook = ReturnType<typeof usePaymentDialog>;

type InvoiceParty =
  | InvoicePersonSummary
  | NonNullable<InvoiceListItem['patient']>;

function parsePaymentAmount(value: number | string): number {
  const parsed =
    typeof value === 'number' ? value : Number.parseFloat(String(value));
  if (!Number.isFinite(parsed)) {
    throw new Error('Invalid invoice amount');
  }

  return parsed;
}

function mapUiPaymentMethodToConvex(
  method: AddInvoicePaymentRequest['paymentMethod']
): 'bank_transfer' | 'card' | 'cash' | 'credit' {
  switch (method) {
    case 'bank_transfer':
      return 'bank_transfer';
    case 'credit':
      return 'credit';
    case 'credit_card':
      return 'card';
    case 'cash':
    case null:
    case undefined:
    default:
      return 'cash';
  }
}

let salesPaymentPrefetchRequestVersion = 0;

function isPrintablePayment(payment: {
  sourceType?: string;
  isReadOnly?: boolean;
}) {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export function prefetchInvoiceThenOpenPaymentDialogForSales(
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
      const freshInvoice = await fetchInvoiceDetails(invoiceData.id);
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
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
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
  const [isPaymentMutationPending, setIsPaymentMutationPending] =
    useState(false);

  const createPayment = useMutation(convexApi.payments.create);
  const invoiceIdForQuery = invoice?.id ?? '';
  const shouldFetchInvoiceDetail = isOpen && !!invoiceIdForQuery;
  const invoiceDetailArgs = useMemo(() => {
    if (
      authedQuerySkip ||
      !activeClinic?.id ||
      !shouldFetchInvoiceDetail
    ) {
      return 'skip' as const;
    }

    return { clinicId: activeClinic.id, invoiceId: invoiceIdForQuery };
  }, [
    authedQuerySkip,
    activeClinic?.id,
    shouldFetchInvoiceDetail,
    invoiceIdForQuery
  ]);
  const invoiceDetailData = useQuery(
    convexApi.invoices.getDetailed,
    invoiceDetailArgs
  );
  const invoiceSnapshot = invoiceDetailData ?? invoice;
  const isInvoiceLoading =
    !authedQuerySkip &&
    shouldFetchInvoiceDetail &&
    invoiceDetailData === undefined;

  const openDialog = useCallback((invoiceData: InvoiceListItem) => {
    prefetchInvoiceThenOpenPaymentDialogForSales(invoiceData);
  }, []);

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

  const submitPaymentToServer = useCallback(
    async (payload: { invoiceId: string; body: AddInvoicePaymentRequest }) => {
      if (!activeClinic?.id) {
        throw new Error('No active clinic');
      }
      if (!invoice) {
        throw new Error('No invoice');
      }
      await createPayment({
        clinicId: activeClinic.id,
        invoiceId: payload.invoiceId,
        paidByPatientId: (selectedPatientId || invoice.patientId) as string,
        amount: parsePaymentAmount(payload.body.amount),
        method: mapUiPaymentMethodToConvex(payload.body.paymentMethod),
        notes: payload.body.notes,
        paidAt: payload.body.receivedAt
          ? new Date(payload.body.receivedAt).getTime()
          : undefined
      });
    },
    [activeClinic?.id, createPayment, invoice, selectedPatientId]
  );

  const handlePayWithBackgroundSync = (): boolean => {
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

    setIsPaymentMutationPending(true);
    const paymentPromise = submitPaymentToServer(payload)
      .then(() => true)
      .catch((error) => {
        console.error('Failed to add payment:', error);
        toast.error(getApiErrorMessage(error));

        return false;
      })
      .finally(() => {
        setIsPaymentMutationPending(false);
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

    setIsPaymentMutationPending(true);
    try {
      await submitPaymentToServer(payload);
    } catch (error) {
      console.error('Failed to add payment:', error);

      return false;
    } finally {
      setIsPaymentMutationPending(false);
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
      invoiceDetailData?.payments?.filter(isPrintablePayment) ?? [];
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
    invoiceDetailData?.payments,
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
    const detailRecord = invoiceDetailData as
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
  }, [invoice, invoiceDetailData]);

  const treatments: InvoiceTreatment[] = useMemo(() => {
    interface RawTreatment {
      id: string;
      treatmentName: string;
      toothNumber: number;
      effectivePrice: number | string | null | undefined;
    }
    const invoiceRecord = invoice as Record<string, unknown> | null;
    const detailRecord = invoiceDetailData as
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
  }, [invoice, invoiceDetailData]);

  const invoiceWithDuration = invoice as
    | (InvoiceListItem & { totalDurationMinutes?: number | null })
    | null;
  const invoiceDetailWithDuration = invoiceDetailData as
    | { totalDurationMinutes?: number | null }
    | undefined;
  const totalDurationMinutes =
    invoiceDetailWithDuration?.totalDurationMinutes ??
    invoiceWithDuration?.totalDurationMinutes ??
    0;

  const invoicePatient: InvoiceParty | null =
    invoiceDetailData?.patient ?? invoice?.patient ?? null;
  const billingPatient: InvoiceParty | null =
    invoiceDetailData?.billingPatient ??
    invoice?.billingPatient ??
    invoicePatient;
  const isBillingToFamilyHead = Boolean(
    billingPatient?.id &&
    invoicePatient?.id &&
    billingPatient.id !== invoicePatient.id
  );

  return {
    isOpen,
    invoice: (invoiceDetailData as InvoiceListItem | null) ?? invoice,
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
    isPaymentPending: isPaymentMutationPending,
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
    handlePayWithBackgroundSync,
    handleBackToCalendar,
    handlePrintReceipt
  };
}
