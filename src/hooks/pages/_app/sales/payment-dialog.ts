import { useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import { refetchNotifications } from '@/api/notifications';
import { useQueryClient } from '@tanstack/react-query';

import {
  type AppointmentDetails,
  type PaymentDialogPayload,
  useDialogsStore
} from '@/stores/dialogs';

export interface Visit {
  id: string;
  title: string | null | undefined;
  startTime: Date | string | null;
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
  const appointmentDetails = extras?.appointmentDetails ?? null;
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [showDetails, setShowDetails] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [cashAmount, setCashAmount] = useState<string>('');
  const cashAmountRef = useRef<string>('');
  const lastInvoiceIdRef = useRef<string | null>(null);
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

  const treatmentPlanId = invoice?.treatmentPlanId ?? null;
  const hasAppointments = (invoice?.appointments?.length ?? 0) > 0;
  const shouldFetchTreatmentPlan =
    isOpen && !!treatmentPlanId && !hasAppointments;
  const treatmentPlanQuery = api.treatmentPlans.hooks.useGetTreatmentPlan(
    treatmentPlanId ?? '',
    { enabled: shouldFetchTreatmentPlan }
  );

  const openDialog = (invoiceData: InvoiceListItem) => {
    const shouldOpenOnSuccessStep = invoiceData.status === 'paid';
    const payload: PaymentDialogPayload = {
      invoice: invoiceData,
      defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
      source: 'sales',
      appointmentDetails: null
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

  const updateAppointmentDetails = (notes: string) => {
    if (!appointmentDetails) return;
    setExtrasFn('payment', {
      appointmentDetails: {
        ...appointmentDetails,
        notes
      }
    });
  };

  const handleBackToAppointmentDetails = () => {
    if (!appointmentDetails) {
      closeDialog();
      return;
    }
    closeDialog();
    openFn('appointmentDetails', appointmentDetails as AppointmentDetails);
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

  const handlePay = async (): Promise<boolean> => {
    if (!invoice) return false;

    const currentCashAmount = cashAmountRef.current;
    const parsed = parseFloat(currentCashAmount);
    const amountReceived =
      currentCashAmount === '' || isNaN(parsed) ? total : parsed;
    const amountPaid = Math.min(
      amountReceived > 0 ? amountReceived : total,
      total
    );
    const changeMoney = Math.max(0, amountReceived - total);

    try {
      await addPaymentMutation.mutateAsync({
        invoiceId: invoice.id,
        body: {
          amount: amountPaid,
          paymentMethod:
            paymentMethod === 'credit_card' ? 'credit_card' : 'cash',
          notes: notes || undefined,
          receivedAt: new Date().toISOString()
        }
      });
      refetchNotifications(queryClient);
    } catch (error) {
      console.error('Failed to add payment:', error);
      return false;
    }

    setPaymentResult({
      amountPaid,
      amountReceived,
      changeMoney,
      paymentMethod,
      paidAt: new Date()
    });
    setIsPaymentComplete(true);
    return true;
  };

  const handleBackToCalendar = () => {
    closeDialog();
  };

  const handlePrintReceipt = async () => {
    if (!invoice) return;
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
    const passedAppointments = invoice?.appointments ?? [];
    const fetchedAppointments = invoiceDetailQuery.data?.appointments ?? [];
    const procedures = treatmentPlanQuery.data?.procedures ?? [];
    if (passedAppointments.length > 0) {
      return passedAppointments.map((appointment) => ({
        id: appointment.id,
        title: appointment.title,
        startTime: appointment.startTime
      }));
    }
    if (procedures.length > 0) {
      return procedures.map((proc) => ({
        id: proc.id,
        title: proc.name,
        startTime: proc.scheduledAt && typeof proc.scheduledAt === 'string' ? proc.scheduledAt : proc.createdAt
      }));
    }
    return fetchedAppointments.map((appointment) => ({
      id: appointment.id,
      title: appointment.title,
      startTime: appointment.startTime
    }));
  }, [
    invoice?.appointments,
    invoiceDetailQuery.data?.appointments,
    treatmentPlanQuery.data?.procedures
  ]);

  const totalDurationMinutes =
    invoiceDetailQuery.data?.totalDurationMinutes ??
    invoice?.totalDurationMinutes ??
    0;

  return {
    isOpen,
    invoice,
    source,
    appointmentDetails,
    selectedPatientId,
    setSelectedPatientId,
    visits,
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
    updateAppointmentDetails,
    handleBackToAppointmentDetails,
    toggleShowDetails,
    selectCashPayment,
    selectCreditCardPayment,
    clearPaymentMethod,
    setQuickAmount,
    handlePay,
    handleBackToCalendar,
    handlePrintReceipt
  };
}
