import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AddInvoiceSplitPaymentRequest,
  InvoiceListItem
} from '@/lib/convex/data/invoices';
import { hooks as invoiceHooks } from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { getErrorMessage } from '@/lib/errors';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { VisitDetails } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  buildSplitPaymentPayload,
  computePaymentDialogAmounts,
  derivePaymentDialogResult,
  getPaymentDialogTotalDurationMinutes,
  isInvoiceAtLeastAsFresh,
  mapPaymentDialogTreatments,
  mapPaymentDialogVisits,
  resolvePaymentDialogBilling,
  resolvePaymentDialogInvoice,
  type PaymentDialogPaymentMethod,
  type PaymentDialogResult
} from '@/hooks/pages/_app/sales/payment-dialog.utils';
import { resolvePaymentReceiptHint } from '@/utils/pages/_app/sales/invoice-payment-utils';
import { previewPaymentReceiptOnDemand as previewPaymentReceipt } from '@/utils/pages/_app/sales/preview-payment-loader';

export type { InvoiceTreatment } from '@/hooks/pages/_app/sales/payment-dialog.utils';
export {
  mapPaymentDialogTreatments as mapInvoiceTreatmentsForTable,
  normalizeInvoiceTreatmentQuantity
} from '@/hooks/pages/_app/sales/payment-dialog.utils';

export type UsePaymentDialogHook = ReturnType<typeof usePaymentDialog>;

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
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentDialogPaymentMethod>(null);
  const [isPatientBalanceEnabled, setIsPatientBalanceEnabled] = useState(false);
  const [cashAmount, setCashAmount] = useState<string>('');
  const [cashAmountReplaceSessionId, setCashAmountReplaceSessionId] =
    useState(0);
  const cashAmountRef = useRef<string>('');
  const lastInvoiceIdRef = useRef<string | null>(null);
  const pendingPaymentPromiseRef = useRef<Promise<boolean> | null>(null);
  const pendingPaymentInvoiceIdRef = useRef<string | null>(null);
  const [isPaymentComplete, setIsPaymentComplete] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentDialogResult | null>(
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
  const invoice = resolvePaymentDialogInvoice({
    detailedInvoice: invoiceDetailQuery.data as InvoiceListItem | undefined,
    paymentDataInvoice,
    mutationInvoice: mutationInvoice as InvoiceListItem | undefined
  });
  const isInvoiceLoading =
    isOpen && !!paymentDataInvoice?.id && invoiceDetailQuery.isPending;

  const billing = resolvePaymentDialogBilling({
    invoice,
    selectedPatientId
  });
  const amounts = computePaymentDialogAmounts({
    invoice,
    paymentResult,
    cashAmount,
    paymentMethod,
    isPatientBalanceEnabled,
    isInvoiceLoading,
    isUpdatingBillingPatient: updateInvoiceBillingPatient.isPending,
    payerAvailableBalance: billing.payerAvailableBalance
  });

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
      lastInvoiceIdRef.current = null;

      return;
    }

    const isNewInvoice = lastInvoiceIdRef.current !== invoice.id;
    if (isNewInvoice) {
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

      return;
    }

    setSelectedPatientId(invoice.patientId);
    setIsPatientBalanceEnabled(false);
  }, [isOpen, invoice?.id, invoice?.patientId]);

  const buildPaymentPayload = () => {
    if (!invoice) {
      return null;
    }

    return buildSplitPaymentPayload({
      invoice,
      amounts,
      paymentMethod,
      notes,
      isInvoiceLoading
    });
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

  const finalizeSuccessfulPayment = (result: PaymentDialogResult) => {
    setPaymentResult(result);
    setIsPaymentComplete(true);
  };

  const handlePayWithBackgroundSync = (): boolean => {
    const payload = buildPaymentPayload();
    if (!payload) return false;

    if (
      pendingPaymentInvoiceIdRef.current === payload.invoiceId &&
      pendingPaymentPromiseRef.current
    ) {
      return true;
    }

    finalizeSuccessfulPayment(payload.result);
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

    finalizeSuccessfulPayment(payload.result);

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

  const selectCashPayment = useCallback(() => {
    const amount = amounts.amountDue.toFixed(2);
    cashAmountRef.current = amount;
    setCashAmount(amount);
    setPaymentMethod('cash');
    setCashAmountReplaceSessionId((sessionId) => sessionId + 1);
  }, [amounts.amountDue]);

  const beginCashPaymentWithSeed = useCallback(
    (key: string) => {
      if (!amounts.hasPayableAmount) {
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
    [amounts.hasPayableAmount]
  );

  const selectCreditCardPayment = () => {
    setPaymentMethod('credit_card');
  };

  const togglePatientBalanceUsage = () => {
    if (!isPatientBalanceEnabled && !amounts.canUsePatientBalance) {
      return;
    }

    setIsPatientBalanceEnabled(!isPatientBalanceEnabled);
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

  const derivedPaymentResult = useMemo(
    () =>
      derivePaymentDialogResult({
        invoice,
        paidAmount: amounts.paidAmount,
        paymentResult
      }),
    [amounts.paidAmount, invoice, paymentResult]
  );

  const visits = useMemo(() => mapPaymentDialogVisits(invoice), [invoice]);
  const treatments = useMemo(
    () => mapPaymentDialogTreatments(invoice),
    [invoice]
  );
  const totalDurationMinutes = getPaymentDialogTotalDurationMinutes(invoice);

  const setCashAmountWithRef = (value: string) => {
    cashAmountRef.current = value;
    setCashAmount(value);
  };

  const handleToggleBillingPatient = useCallback(async () => {
    if (
      !invoice ||
      !billing.invoicePatient ||
      !billing.familyHeadPatient ||
      !billing.canToggleBillingPatient ||
      updateInvoiceBillingPatient.isPending
    ) {
      return;
    }

    const nextBillingPatient = billing.isBillingToFamilyHead
      ? billing.invoicePatient
      : billing.familyHeadPatient;

    try {
      const updatedInvoice = await updateInvoiceBillingPatient.mutateAsync({
        invoiceId: invoice.id,
        body: {
          billingPatientId: billing.isBillingToFamilyHead
            ? billing.invoicePatient.id
            : billing.familyHeadPatient.id
        }
      });
      setSelectedPatientId(nextBillingPatient.id);
      syncCurrentPaymentInvoice(updatedInvoice);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [
    billing.canToggleBillingPatient,
    billing.familyHeadPatient,
    billing.invoicePatient,
    billing.isBillingToFamilyHead,
    invoice,
    syncCurrentPaymentInvoice,
    updateInvoiceBillingPatient
  ]);

  return {
    isOpen,
    invoice,
    invoicePatient: billing.invoicePatient,
    billingPatient: billing.billingPatient,
    familyHeadPatient: billing.familyHeadPatient,
    billToName: billing.billingPatient?.fullName ?? '-',
    invoicePatientName: billing.invoicePatient?.fullName ?? '-',
    canToggleBillingPatient: billing.canToggleBillingPatient,
    isBillingToFamilyHead: billing.isBillingToFamilyHead,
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
    subtotal: amounts.subtotal,
    discount: amounts.discount,
    total: amounts.total,
    paidAmount: amounts.paidAmount,
    totalPaidAmount: amounts.totalPaidAmount,
    amountDue: amounts.amountDue,
    directPaymentAmountDue: amounts.directPaymentAmountDue,
    usedPatientBalanceAmount: amounts.usedPatientBalanceAmount,
    paymentChangeAmount: amounts.paymentChangeAmount,
    hasPayableAmount: amounts.hasPayableAmount,
    payerAvailableBalance: billing.payerAvailableBalance,
    patientBalancePaymentAmount: amounts.patientBalancePaymentAmount,
    canUsePatientBalance: amounts.canUsePatientBalance,
    showUseCreditsControl: amounts.showUseCreditsControl,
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
