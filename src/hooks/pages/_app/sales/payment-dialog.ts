import { useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';

export interface Visit {
  id: string;
  title: string;
  scheduledAt: Date;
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
  notes: string;
  showDetails: boolean;
  paymentMethod: PaymentMethod;
  cashAmount: string;
  isPaymentComplete: boolean;
  paymentResult: PaymentResult | null;
}

const MOCK_VISITS: Visit[] = [
  { id: '1', title: 'فحص أولي', scheduledAt: new Date('2026-01-05T10:00:00') },
  { id: '2', title: 'تنظيف الأسنان', scheduledAt: new Date('2026-01-12T14:30:00') },
  { id: '3', title: 'متابعة العلاج', scheduledAt: new Date('2026-01-20T09:00:00') }
];

export type UsePaymentDialogHook = ReturnType<typeof usePaymentDialog>;

export function usePaymentDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [defaultStep, setDefaultStep] = useState(0);
  const [invoice, setInvoice] = useState<InvoiceListItem | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [visits, setVisits] = useState<Visit[]>(MOCK_VISITS);
  const [notes, setNotes] = useState<string>('');
  const [showDetails, setShowDetails] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [cashAmount, setCashAmount] = useState<string>('');
  const cashAmountRef = useRef<string>('');
  const [isPaymentComplete, setIsPaymentComplete] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);

  const addPaymentMutation = api.invoices.useAddInvoicePayment();

  const shouldFetchInvoiceDetail =
    isOpen && !!invoice?.id && invoice?.status === 'paid';
  const invoiceDetailQuery = api.invoices.useGetInvoice(invoice?.id ?? '', {
    enabled: shouldFetchInvoiceDetail
  });

  const openDialog = (invoiceData: InvoiceListItem) => {
    const shouldOpenOnSuccessStep = invoiceData.status === 'paid';
    setDefaultStep(shouldOpenOnSuccessStep ? 2 : 0);
    setInvoice(invoiceData);
    setSelectedPatientId(invoiceData.patientId);
    setVisits(MOCK_VISITS);
    setNotes('');
    setShowDetails(false);
    setPaymentMethod(null);
    cashAmountRef.current = '';
    setCashAmount('');
    setIsPaymentComplete(shouldOpenOnSuccessStep);
    setPaymentResult(null);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
    setDefaultStep(0);
    setInvoice(null);
    setSelectedPatientId('');
    setVisits([]);
    setNotes('');
    setShowDetails(false);
    setPaymentMethod(null);
    cashAmountRef.current = '';
    setCashAmount('');
    setIsPaymentComplete(false);
    setPaymentResult(null);
  };

  const selectCashPayment = () => {
    const amount = total.toFixed(2);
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
    const amountReceived = currentCashAmount === '' || isNaN(parsed) ? total : parsed;
    const amountPaid = amountReceived > 0 ? amountReceived : total;
    const changeMoney = Math.max(0, amountReceived - total);

    try {
      await addPaymentMutation.mutateAsync({
        invoiceId: invoice.id,
        body: {
          amount: amountPaid,
          paymentMethod: paymentMethod === 'credit_card' ? 'credit_card' : 'cash',
          notes: notes || undefined,
          receivedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Failed to add payment (continuing for UI flow):', error);
      // Proceed anyway as requested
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
      const { downloadInvoice } = await import(
        '@/utils/pages/sales'
      );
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

    const paidAt = latestPayment ? new Date(latestPayment.receivedAt) : new Date(invoice.updatedAt);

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

  return {
    isOpen,
    invoice,
    selectedPatientId,
    setSelectedPatientId,
    visits,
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
