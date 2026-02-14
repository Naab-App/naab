import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type {
  AddInvoicePaymentRequest,
  InvoiceListItem
} from '@/api/invoices/types';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type {
  PaymentDialogPayload,
  VisitDetails
} from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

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

export function usePaymentDialog() {
  const queryClient = useQueryClient();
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
      enabled: shouldFetchInvoiceDetail
    }
  );

  const openDialog = (invoiceData: InvoiceListItem) => {
    const shouldOpenOnSuccessStep = invoiceData.status === 'paid';
    const payload: PaymentDialogPayload = {
      invoice: invoiceData,
      defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
      source: 'sales',
      visitDetails: null
    };
    openFn('payment', payload);
    setSelectedPatientId(invoiceData.patientId);
    setNotes('');
    setShowDetails(false);
    setPaymentMethod(null);
    cashAmountRef.current = '';
    setCashAmount('');
    setIsPaymentComplete(shouldOpenOnSuccessStep);
    setPaymentResult(null);
  };

  const closeDialog = () => {
    closeFn('payment');
    setSelectedPatientId('');
    setNotes('');
    setShowDetails(false);
    setPaymentMethod(null);
    cashAmountRef.current = '';
    setCashAmount('');
    setIsPaymentComplete(false);
    setPaymentResult(null);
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
    if (!invoice) return null;

    const now = new Date();
    const currentCashAmount = cashAmountRef.current;
    const parsed = parseFloat(currentCashAmount);
    const amountReceived =
      currentCashAmount === '' || Number.isNaN(parsed) ? total : parsed;
    const amountPaid = Math.min(
      amountReceived > 0 ? amountReceived : total,
      total
    );
    const changeMoney = Math.max(0, amountReceived - total);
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

    const paymentPromise = addPaymentMutation
      .mutateAsync({
        invoiceId: payload.invoiceId,
        body: payload.body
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

    try {
      await addPaymentMutation.mutateAsync({
        invoiceId: payload.invoiceId,
        body: payload.body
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
      const { downloadInvoice } = await import('@/utils/pages/sales');
      await downloadInvoice(invoice);
    } catch (error) {
      console.error('Failed to generate invoice PDF:', error);
    }
  };

  const toggleShowDetails = () => {
    setShowDetails(!showDetails);
  };

  const subtotal = invoice
    ? invoice.status === 'paid'
      ? invoice.totalAmount
      : invoice.balance
    : 0;
  const tax = 0;
  const total = subtotal + tax;

  const derivedPaymentResult = useMemo((): PaymentResult | null => {
    if (paymentResult) {
      return paymentResult;
    }

    if (!invoice || invoice.status !== 'paid') {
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
      : new Date(invoice.updatedAt);

    return {
      amountPaid: invoice.paidAmount,
      amountReceived: invoice.paidAmount,
      changeMoney: 0,
      paymentMethod: null,
      paidAt
    };
  }, [invoice, invoiceDetailQuery.data?.payments, paymentResult]);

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

    if (passedVisits.length > 0) {
      return passedVisits.map((visit) => ({
        id: visit.id,
        title: visit.title,
        startTime: visit.startTime,
        dentistName: visit.dentistName
      }));
    }

    return fetchedVisits.map((visit) => ({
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
      effectivePrice: number;
    }
    const invoiceRecord = invoice as Record<string, unknown> | null;
    const detailRecord = invoiceDetailQuery.data as
      | Record<string, unknown>
      | undefined;
    const passedTreatments = (invoiceRecord?.treatments ??
      []) as RawTreatment[];
    const fetchedTreatments = (detailRecord?.treatments ??
      []) as RawTreatment[];
    const source =
      passedTreatments.length > 0 ? passedTreatments : fetchedTreatments;

    return source.map((t) => ({
      id: t.id,
      treatmentName: t.treatmentName,
      toothNumber: t.toothNumber,
      effectivePrice: t.effectivePrice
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

  return {
    isOpen,
    invoice,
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
    tax,
    total,
    paymentMethod,
    cashAmount,
    setCashAmount: setCashAmountWithRef,
    isPaymentComplete,
    isPaymentPending: addPaymentMutation.isPending,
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
