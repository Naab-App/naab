import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { DentistContext } from '@/api/invoices/cache-utils';
import type {
  AddInvoicePaymentRequest,
  InvoiceListItem,
  InvoicePersonSummary
} from '@/api/invoices/types';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/use-permissions';
import type {
  PaymentDialogPayload,
  VisitDetails
} from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { parseNumeric } from '@/utils/common/currency';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { downloadInvoice } from '@/utils/pages/sales';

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
  invoice: InvoiceListItem | null,
  myDentistId: string | null
): DentistContext | undefined {
  if (!invoice || !myDentistId) return undefined;

  const visitData = (invoice as Record<string, unknown>).visit as
    | { dentistId?: string | null; commissionRate?: number | null }
    | null
    | undefined;

  const invoiceDentistId = visitData?.dentistId ?? null;
  const commissionRate = visitData?.commissionRate ?? 0;

  if (!invoiceDentistId) return undefined;

  return {
    myDentistId,
    invoiceDentistId,
    commissionRate
  };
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
  const cashAmountRef = useRef<string>('');
  const lastInvoiceIdRef = useRef<string | null>(null);
  const openRequestVersionRef = useRef(0);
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
  const isInvoiceLoading =
    shouldFetchInvoiceDetail && invoiceDetailQuery.isPending;

  const openDialog = useCallback(
    (invoiceData: InvoiceListItem) => {
      const openDialogWithInvoice = (invoiceForDialog: InvoiceListItem) => {
        const shouldOpenOnSuccessStep = invoiceForDialog.status === 'paid';
        const payload: PaymentDialogPayload = {
          invoice: invoiceForDialog,
          defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
          source: 'sales',
          visitDetails: null
        };
        openFn('payment', payload);
        setSelectedPatientId(invoiceForDialog.patientId);
        setNotes('');
        setShowDetails(false);
        setPaymentMethod(null);
        cashAmountRef.current = '';
        setCashAmount('');
        setIsPaymentComplete(shouldOpenOnSuccessStep);
        setPaymentResult(null);
      };

      void (async () => {
        const requestVersion = ++openRequestVersionRef.current;
        try {
          const freshInvoice = await queryClient.fetchQuery({
            queryKey: api.invoices.keys.detail(invoiceData.id),
            queryFn: () => api.invoices.functions.getInvoice(invoiceData.id),
            staleTime: 0
          });
          if (openRequestVersionRef.current !== requestVersion) {
            return;
          }
          openDialogWithInvoice(freshInvoice as InvoiceListItem);
        } catch {
          if (openRequestVersionRef.current !== requestVersion) {
            return;
          }
          openDialogWithInvoice(invoiceData);
        }
      })();
    },
    [openFn, queryClient]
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
    setIsPaymentComplete(shouldOpenOnSuccessStep);
    setPaymentResult(null);
  }, [invoice, isOpen]);

  const selectCashPayment = () => {
    const amount = '0';
    cashAmountRef.current = amount;
    setCashAmount(amount);
    setPaymentMethod('cash');
  };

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
      invoice,
      permissions.dentistId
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
      invoice,
      permissions.dentistId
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
      await downloadInvoice(invoice);
    } catch (error) {
      console.error('Failed to generate invoice PDF:', error);
    }
  };

  const toggleShowDetails = () => {
    setShowDetails(!showDetails);
  };

  const invoiceSnapshot = invoiceDetailQuery.data ?? invoice;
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

  useEffect(() => {
    if (!isOpen || !invoiceSnapshot) {
      return;
    }

    // #region agent log
    fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '9a37d6'
      },
      body: JSON.stringify({
        sessionId: '9a37d6',
        runId: 'investigation-1',
        hypothesisId: 'H5',
        location: 'hooks/pages/_app/sales/payment-dialog.ts:invoiceSnapshot',
        message: 'payment dialog invoice snapshot totals',
        data: {
          invoiceId: invoiceSnapshot.id,
          status: invoiceSnapshot.status,
          totalAmount: parseNumeric(invoiceSnapshot.totalAmount),
          paidAmount: parseNumeric(invoiceSnapshot.paidAmount),
          balance:
            invoiceSnapshot.balance === null ||
            invoiceSnapshot.balance === undefined
              ? null
              : parseNumeric(invoiceSnapshot.balance),
          amountDue,
          isInvoiceLoading:
            shouldFetchInvoiceDetail && invoiceDetailQuery.isFetching
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion
  }, [
    amountDue,
    invoiceDetailQuery.isFetching,
    invoiceSnapshot,
    isOpen,
    shouldFetchInvoiceDetail
  ]);

  const derivedPaymentResult = useMemo((): PaymentResult | null => {
    if (paymentResult) {
      return paymentResult;
    }

    if (!invoiceSnapshot || invoiceSnapshot.status !== 'paid') {
      return null;
    }

    const payments = invoiceDetailQuery.data?.payments ?? [];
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
