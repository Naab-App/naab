import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TreatmentScope } from '@naab/shared/clinical';
import type {
  AddInvoicePaymentRequest,
  AddInvoiceSplitPaymentRequest,
  InvoiceListItem,
  InvoicePersonSummary
} from '@/lib/convex/data/invoices';
import { hooks as invoiceHooks } from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { getErrorMessage } from '@/lib/errors';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { VisitDetails } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import { parseNumeric } from '@/utils/common/currency';
import { resolvePaymentReceiptHint } from '@/utils/pages/_app/sales/invoice-payment-utils';
import { previewPaymentReceipt } from '@/utils/pages/sales';

interface Visit {
  id: string;
  title: string | null | undefined;
  startTime: Date | string | null;
  dentistName?: string | null;
}

export interface InvoiceTreatmentPlacement {
  scope?: TreatmentScope | null;
  toothNumber: number;
  toothNumbers: number[];
}

export interface InvoiceTreatment {
  id: string;
  treatmentName: string;
  toothNumber: number;
  toothNumbers: number[];
  scope?: TreatmentScope | null;
  effectivePrice: number;
  quantity: number;
  placements?: InvoiceTreatmentPlacement[];
}

type PaymentMethod = 'cash' | 'credit_card' | 'credit' | null;

interface PaymentResult {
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

function getInvoiceUpdatedAtTime(invoice: Pick<InvoiceListItem, 'updatedAt'>) {
  const time = Date.parse(invoice.updatedAt);

  return Number.isFinite(time) ? time : 0;
}

function isInvoiceAtLeastAsFresh(
  candidate: InvoiceListItem,
  current: InvoiceListItem
) {
  return getInvoiceUpdatedAtTime(candidate) >= getInvoiceUpdatedAtTime(current);
}

function isPrintablePayment(payment: {
  sourceType?: string;
  isReadOnly?: boolean;
}) {
  return !payment.isReadOnly && payment.sourceType !== 'patient_balance';
}

export function normalizeInvoiceTreatmentQuantity(
  quantity: number | string | null | undefined
) {
  return Math.max(1, Math.floor(parseNumeric(quantity ?? 1)));
}

export function openPaymentDialogForSalesInvoice(
  invoiceData: InvoiceListItem
): void {
  const shouldOpenOnSuccessStep = invoiceData.status === 'paid';
  useDialogsStore.getState().open('payment', {
    invoice: invoiceData,
    defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
    source: 'sales',
    visitDetails: null
  });
}

export function usePaymentDialog() {
  const { t } = useTranslation();
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const setExtrasFn = useDialogsStore((state) => state.setExtras);
  const isOpen = useDialogsStore((state) => state.isOpen('payment'));
  const paymentData = useDialogsStore((state) => state.getData('payment'));
  const extras = useDialogsStore((state) => state.getExtras('payment'));
  const paymentDataInvoice = paymentData?.invoice ?? null;
  const defaultStep = extras?.defaultStep ?? 0;
  const source = extras?.source ?? 'sales';
  const visitDetails = extras?.visitDetails ?? null;
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [showDetails, setShowDetails] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [isPatientBalanceEnabled, setIsPatientBalanceEnabled] = useState(false);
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

  const queryClient = useQueryClient();
  const addInvoiceSplitPayment = invoiceHooks.useAddInvoiceSplitPayment();
  const updateInvoiceBillingPatient =
    invoiceHooks.useUpdateInvoiceBillingPatient();
  const mutationInvoice = updateInvoiceBillingPatient.data;
  const invoiceDetailQuery = invoiceHooks.useGetInvoice(
    paymentDataInvoice?.id ?? '',
    {
      enabled: isOpen && !!paymentDataInvoice?.id
    }
  );
  const detailedInvoice = invoiceDetailQuery.data;
  const baseInvoice =
    detailedInvoice &&
    paymentDataInvoice &&
    isInvoiceAtLeastAsFresh(
      detailedInvoice as InvoiceListItem,
      paymentDataInvoice
    )
      ? (detailedInvoice as InvoiceListItem)
      : detailedInvoice
        ? (detailedInvoice as InvoiceListItem)
        : paymentDataInvoice;
  const invoice =
    baseInvoice &&
    mutationInvoice?.id === baseInvoice.id &&
    isInvoiceAtLeastAsFresh(mutationInvoice, baseInvoice)
      ? mutationInvoice
      : baseInvoice;
  const invoiceSnapshot = invoice;
  const isInvoiceLoading =
    isOpen && !!paymentDataInvoice?.id && invoiceDetailQuery.isPending;

  const openDialog = useCallback((invoiceData: InvoiceListItem) => {
    openPaymentDialogForSalesInvoice(invoiceData);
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

  const syncCurrentPaymentInvoice = useCallback(
    (updatedInvoice: InvoiceListItem) => {
      if (paymentDataInvoice?.id !== updatedInvoice.id) {
        return;
      }

      queryClient.setQueryData(
        invoiceQueries.detail(updatedInvoice.id).queryKey,
        updatedInvoice
      );
      openFn('payment', {
        invoice: updatedInvoice,
        defaultStep,
        source,
        visitDetails
      });
    },
    [
      defaultStep,
      openFn,
      paymentDataInvoice?.id,
      queryClient,
      source,
      visitDetails
    ]
  );

  useEffect(() => {
    if (
      !mutationInvoice ||
      !paymentDataInvoice ||
      mutationInvoice === paymentDataInvoice ||
      mutationInvoice.id !== paymentDataInvoice.id ||
      !isInvoiceAtLeastAsFresh(mutationInvoice, paymentDataInvoice)
    ) {
      return;
    }

    syncCurrentPaymentInvoice(mutationInvoice);
  }, [mutationInvoice, paymentDataInvoice, syncCurrentPaymentInvoice]);

  useEffect(() => {
    if (!isOpen || !invoice) {
      return;
    }
    setSelectedPatientId(invoice.patientId);
    setIsPatientBalanceEnabled(false);
  }, [isOpen, invoice?.patientId]);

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
    setIsPatientBalanceEnabled(false);
    cashAmountRef.current = '';
    setCashAmount('');
    setCashAmountReplaceSessionId(0);
    setIsPaymentComplete(shouldOpenOnSuccessStep);
    setPaymentResult(null);
  }, [invoice, isOpen]);

  const buildPaymentPayload = (): null | {
    invoiceId: string;
    body: AddInvoiceSplitPaymentRequest;
    result: PaymentResult;
  } => {
    if (isInvoiceLoading || !hasPayableAmount) {
      return null;
    }

    if (!invoice) return null;

    const now = new Date();
    const receivedAt = now.toISOString();
    const directPaymentMethod: NonNullable<
      AddInvoicePaymentRequest['paymentMethod']
    > = paymentMethod === 'credit_card' ? 'credit_card' : 'cash';
    const amountPaid = paymentTargetAmount;
    const entries: AddInvoiceSplitPaymentRequest['entries'] = [];
    if (usedPatientBalanceAmount > 0) {
      entries.push({
        amount: usedPatientBalanceAmount.toFixed(2),
        paymentMethod: 'credit',
        notes: notes || undefined,
        receivedAt
      });
    }
    if (directPaymentAmountDue > 0) {
      entries.push({
        amount: directPaymentAmountDue.toFixed(2),
        paymentMethod: directPaymentMethod,
        notes: notes || undefined,
        receivedAt
      });
    }
    if (entries.length === 0) {
      return null;
    }
    const resultPaymentMethod: PaymentMethod =
      directPaymentAmountDue > 0
        ? directPaymentMethod === 'credit_card'
          ? 'credit_card'
          : 'cash'
        : 'credit';

    const body: AddInvoiceSplitPaymentRequest = {
      entries
    };

    const result: PaymentResult = {
      amountPaid,
      amountReceived: amountPaid + paymentChangeAmount,
      changeMoney: paymentChangeAmount,
      paymentMethod: resultPaymentMethod,
      paidAt: now
    };

    return {
      invoiceId: invoice.id,
      body,
      result
    };
  };

  const submitPaymentToServer = useCallback(
    async (payload: {
      invoiceId: string;
      body: AddInvoiceSplitPaymentRequest;
    }) => {
      if (!invoice) {
        throw new Error('No invoice');
      }
      await addInvoiceSplitPayment.mutateAsync({
        invoiceId: payload.invoiceId,
        body: {
          ...payload.body,
          paidByPatientId: selectedPatientId || invoice.patientId
        }
      });
    },
    [addInvoiceSplitPayment, invoice, selectedPatientId]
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
        toast.error(getErrorMessage(error));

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
      const paymentHint = paymentResult
        ? resolvePaymentReceiptHint(invoice, {
            paidAt: paymentResult.paidAt,
            amountPaid: paymentResult.amountPaid,
            amountReceived: paymentResult.amountReceived,
            changeMoney: paymentResult.changeMoney,
            paymentMethod: paymentResult.paymentMethod
          })
        : undefined;

      await previewPaymentReceipt({
        invoice,
        paymentHint
      });
    } catch {
      toast.error(t('sales.previewPaymentReceiptError'));
    }
  };
  const handlePrintReceiptIntent = handlePrintReceipt;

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
  const hasPayableAmount = amountDue > 0;
  const totalPaidAmount = Math.min(
    total,
    paidAmount + (paymentResult?.amountPaid ?? 0)
  );
  const invoicePatient: InvoiceParty | null = invoice?.patient ?? null;
  const familyHeadPatient: InvoiceParty | null =
    invoiceSnapshot?.familyHeadPatient ?? null;
  const billingPatient: InvoiceParty | null =
    selectedPatientId === familyHeadPatient?.id
      ? familyHeadPatient
      : invoicePatient;
  const payerAvailableBalance = Math.max(
    0,
    parseNumeric(billingPatient?.availableBalance)
  );
  const cashAmountValue = parseFloat(cashAmount);
  const tenderedAmount =
    cashAmount === '' || Number.isNaN(cashAmountValue)
      ? amountDue
      : cashAmountValue;
  const paymentTargetAmount = Math.min(
    tenderedAmount > 0 ? tenderedAmount : amountDue,
    amountDue
  );
  const patientBalancePaymentAmount = Math.min(
    paymentTargetAmount,
    payerAvailableBalance
  );
  const usedPatientBalanceAmount = isPatientBalanceEnabled
    ? patientBalancePaymentAmount
    : 0;
  const directPaymentAmountDue = Math.max(
    paymentTargetAmount - usedPatientBalanceAmount,
    0
  );
  const directPaymentAmountReceived = Math.max(
    tenderedAmount - usedPatientBalanceAmount,
    0
  );
  const paymentChangeAmount =
    paymentMethod === 'credit_card'
      ? 0
      : Math.max(directPaymentAmountReceived - directPaymentAmountDue, 0);
  const canUsePatientBalance =
    !isInvoiceLoading &&
    !updateInvoiceBillingPatient.isPending &&
    hasPayableAmount &&
    patientBalancePaymentAmount > 0;
  const showUseCreditsControl =
    canUsePatientBalance ||
    (isPatientBalanceEnabled && patientBalancePaymentAmount > 0);

  const selectCashPayment = useCallback(() => {
    const amount = amountDue.toFixed(2);
    cashAmountRef.current = amount;
    setCashAmount(amount);
    setPaymentMethod('cash');
    setCashAmountReplaceSessionId((s) => s + 1);
  }, [amountDue]);

  const beginCashPaymentWithSeed = useCallback(
    (key: string) => {
      if (!hasPayableAmount) {
        return false;
      }

      const seed =
        key === '.' || key === ','
          ? '0.'
          : /^\d$/.test(key)
            ? key
            : null;

      if (!seed) {
        return false;
      }

      cashAmountRef.current = seed;
      setCashAmount(seed);
      setPaymentMethod('cash');

      return true;
    },
    [hasPayableAmount]
  );

  const selectCreditCardPayment = () => {
    setPaymentMethod('credit_card');
  };

  const togglePatientBalanceUsage = () => {
    if (!isPatientBalanceEnabled && !canUsePatientBalance) {
      return;
    }

    const nextEnabled = !isPatientBalanceEnabled;
    setIsPatientBalanceEnabled(nextEnabled);
  };

  const clearPaymentMethod = () => {
    setPaymentMethod(null);
    setIsPatientBalanceEnabled(false);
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
      invoiceSnapshot?.payments?.filter(isPrintablePayment) ?? [];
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
  }, [invoiceSnapshot, paidAmount, paymentResult]);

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
    const passedVisits = (invoiceRecord?.visits ?? []) as RawVisit[];

    return passedVisits.map((visit) => ({
      id: visit.id,
      title: visit.title,
      startTime: visit.startTime,
      dentistName: visit.dentistName
    }));
  }, [invoice]);

  const treatments: InvoiceTreatment[] = useMemo(() => {
    interface RawTreatment {
      id: string;
      treatmentName: string;
      toothNumber: number;
      toothNumbers?: number[];
      scope?: TreatmentScope | null;
      effectivePrice: number | string | null | undefined;
      quantity?: number | string | null;
      placements?: InvoiceTreatmentPlacement[];
    }
    const invoiceRecord = invoice as Record<string, unknown> | null;
    const passedTreatments = (invoiceRecord?.treatments ??
      []) as RawTreatment[];

    return passedTreatments.map((t) => ({
      id: t.id,
      treatmentName: t.treatmentName,
      toothNumber: t.toothNumber,
      toothNumbers: t.toothNumbers ?? [t.toothNumber],
      scope: t.scope ?? 'tooth',
      effectivePrice: parseNumeric(t.effectivePrice),
      quantity: normalizeInvoiceTreatmentQuantity(t.quantity),
      placements: t.placements
    }));
  }, [invoice]);

  const invoiceWithDuration = invoice as
    | (InvoiceListItem & { totalDurationMinutes?: number | null })
    | null;
  const totalDurationMinutes = invoiceWithDuration?.totalDurationMinutes ?? 0;

  const canToggleBillingPatient = !!(
    invoiceSnapshot?.id &&
    invoicePatient?.id &&
    familyHeadPatient?.id &&
    familyHeadPatient.id !== invoicePatient.id
  );
  const isBillingToFamilyHead = !!(
    canToggleBillingPatient && billingPatient?.id === familyHeadPatient?.id
  );

  const handleToggleBillingPatient = useCallback(async () => {
    if (
      !invoiceSnapshot ||
      !invoicePatient ||
      !familyHeadPatient ||
      !canToggleBillingPatient ||
      updateInvoiceBillingPatient.isPending
    ) {
      return;
    }

    const nextBillingPatient = isBillingToFamilyHead
      ? invoicePatient
      : familyHeadPatient;

    try {
      const updatedInvoice = await updateInvoiceBillingPatient.mutateAsync({
        invoiceId: invoiceSnapshot.id,
        body: {
          billingPatientId: isBillingToFamilyHead
            ? invoicePatient.id
            : familyHeadPatient.id
        }
      });
      setSelectedPatientId(nextBillingPatient.id);
      syncCurrentPaymentInvoice(updatedInvoice);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [
    canToggleBillingPatient,
    familyHeadPatient,
    invoicePatient,
    invoiceSnapshot,
    isBillingToFamilyHead,
    defaultStep,
    source,
    syncCurrentPaymentInvoice,
    updateInvoiceBillingPatient,
    visitDetails
  ]);

  return {
    isOpen,
    invoice,
    invoicePatient,
    billingPatient,
    familyHeadPatient,
    billToName: billingPatient?.fullName ?? '-',
    invoicePatientName: invoicePatient?.fullName ?? '-',
    canToggleBillingPatient,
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
    directPaymentAmountDue,
    usedPatientBalanceAmount,
    paymentChangeAmount,
    hasPayableAmount,
    payerAvailableBalance,
    patientBalancePaymentAmount,
    canUsePatientBalance,
    showUseCreditsControl,
    isPatientBalanceEnabled,
    paymentMethod,
    cashAmount,
    cashAmountReplaceSessionId,
    setCashAmount: setCashAmountWithRef,
    isPaymentComplete,
    isPaymentPending: isPaymentMutationPending,
    isInvoiceLoading,
    isUpdatingBillingPatient: updateInvoiceBillingPatient.isPending,
    paymentResult: derivedPaymentResult,
    defaultStep,
    openDialog,
    closeDialog,
    updateVisitDetails,
    handleBackToVisitDetails,
    toggleShowDetails,
    selectCashPayment,
    beginCashPaymentWithSeed,
    selectCreditCardPayment,
    togglePatientBalanceUsage,
    clearPaymentMethod,
    setQuickAmount,
    handleToggleBillingPatient,
    handlePay,
    handlePayWithBackgroundSync,
    handleBackToCalendar,
    handlePrintReceipt,
    handlePrintReceiptIntent
  };
}
