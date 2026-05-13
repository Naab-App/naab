import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type InvoiceListItem,
  type InvoicePayment,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import {
  ERROR_CODES,
  getAppError,
  getAppErrorMessage,
  handleAppError
} from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useInvoicePermissions } from '@/hooks/common/invoice-permissions';
import { usePermissions } from '@/hooks/common/permissions';
import type { PaymentRecord } from '@/hooks/pages/_app/sales/sales-table';
import { parseNumeric } from '@/utils/common/currency';
import {
  getInvoicePaymentReceiptNumber,
  getInvoicePaymentTimestamp,
  isPrintableInvoicePayment
} from '@/utils/pages/_app/sales/invoice-payment-utils';
import {
  previewPaymentReceipt,
  warmPaymentReceiptPreview
} from '@/utils/pages/_app/sales/preview-payment';

interface InvoicePaymentsExpansionRowPropsHook {
  payments?: InvoicePayment[];
  invoice?: InvoiceListItem;
}

interface PendingRefund {
  paymentId: string;
  amount: number;
}

interface PendingUpdateAmount {
  paymentId: string;
  currentAmount: number;
}

function paymentEditWouldOverpayInvoice(
  invoice: InvoiceListItem,
  currentGrossAmount: number,
  parsedAmount: number
): boolean {
  const totalCents = Math.round(parseNumeric(invoice.totalAmount) * 100);
  const paidCents = Math.round(parseNumeric(invoice.paidAmount) * 100);
  const currentCents = Math.round(currentGrossAmount * 100);
  const maxAllowedCents = totalCents - paidCents + currentCents;
  const parsedCents = Math.round(parsedAmount * 100);

  return parsedCents > maxAllowedCents;
}

function mapInvoicePaymentToRecord(payment: InvoicePayment): PaymentRecord {
  const paidByPatientName =
    typeof payment.paidByPatientName === 'string'
      ? payment.paidByPatientName.trim()
      : '';

  return {
    id: payment.id,
    amount: parseNumeric(payment.amount),
    paymentDate: payment.receivedAt,
    paymentMethod: payment.paymentMethod,
    receiptNumber: getInvoicePaymentReceiptNumber(payment),
    paidByPatientName: paidByPatientName.length > 0 ? paidByPatientName : '-',
    isReadOnly: !isPrintableInvoicePayment(payment)
  };
}

export function useInvoicePaymentsExpansionRow(
  props: InvoicePaymentsExpansionRowPropsHook
) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const invoicePermissions = useInvoicePermissions();
  const invoiceDetailQuery = invoiceHooks.useGetInvoice(
    props.invoice?.id ?? '',
    {
      enabled: !!props.invoice?.id
    }
  );
  const invoice =
    (invoiceDetailQuery.data as InvoiceListItem | undefined) ?? props.invoice;
  const payments = invoice?.payments ?? props.payments ?? [];
  const hasFreshPayments = !!invoiceDetailQuery.data || !props.invoice?.id;
  const canRefundPayment = invoicePermissions.canRefundForDentist(
    invoice?.dentistId
  );

  const deletePayment = invoiceHooks.useDeleteInvoicePayment();
  const updatePaymentAmount = invoiceHooks.useUpdateInvoicePayment();

  const refundPermissionToastShownRef = useRef(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [pendingRefund, setPendingRefund] = useState<PendingRefund | null>(
    null
  );
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [pendingUpdateAmount, setPendingUpdateAmount] =
    useState<PendingUpdateAmount | null>(null);
  const [newAmount, setNewAmount] = useState('');
  const [updateAmountError, setUpdateAmountError] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!refundDialogOpen) {
      refundPermissionToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (canRefundPayment) {
      refundPermissionToastShownRef.current = false;

      return;
    }

    setRefundDialogOpen(false);
    setPendingRefund(null);
    if (!refundPermissionToastShownRef.current) {
      refundPermissionToastShownRef.current = true;
      toast.error(t('errors.permissionDenied'));
    }
  }, [canRefundPayment, permissions.isPermissionsReady, refundDialogOpen, t]);

  const handleRefundClick = (paymentId: string) => {
    if (!canRefundPayment) {
      if (permissions.isPermissionsReady) {
        toast.error(t('errors.permissionDenied'));
      }

      return;
    }

    const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
    if (payment && isPrintableInvoicePayment(payment)) {
      setPendingRefund({
        paymentId,
        amount: parseNumeric(payment.amount)
      });
      setRefundDialogOpen(true);
    }
  };

  const handleConfirmRefund = () => {
    if (!pendingRefund) return;
    if (!canRefundPayment) {
      setRefundDialogOpen(false);
      setPendingRefund(null);
      toast.error(t('errors.permissionDenied'));

      return;
    }

    void deletePayment
      .mutateAsync(pendingRefund.paymentId)
      .then(() => {
        toast.success(t('sales.table.paymentHistory.refundSuccess'));
        setRefundDialogOpen(false);
      })
      .catch((error: unknown) => {
        handleAppError(error);
      });
  };

  const handleUpdateAmountClick = (paymentId: string) => {
    const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
    if (payment && isPrintableInvoicePayment(payment)) {
      const currentAmount = parseNumeric(payment.amount);
      setPendingUpdateAmount({ paymentId, currentAmount });
      setNewAmount(String(currentAmount));
      setUpdateAmountError(null);
      setUpdateDialogOpen(true);
    }
  };

  const handleConfirmUpdateAmount = () => {
    if (!pendingUpdateAmount) return;

    const parsedAmount = parseFloat(newAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    if (
      invoice &&
      pendingUpdateAmount &&
      paymentEditWouldOverpayInvoice(
        invoice,
        pendingUpdateAmount.currentAmount,
        parsedAmount
      )
    ) {
      setUpdateAmountError(t('errors.codes.INVOICE_OVERPAYMENT'));

      return;
    }

    void updatePaymentAmount
      .mutateAsync({
        paymentId: pendingUpdateAmount.paymentId,
        body: { amount: parsedAmount }
      })
      .then(() => {
        toast.success(t('sales.table.paymentHistory.updateAmountSuccess'));
        setUpdateDialogOpen(false);
      })
      .catch((error: unknown) => {
        const appError = getAppError(error);
        if (appError.isCode(ERROR_CODES.INVOICE_OVERPAYMENT)) {
          setUpdateAmountError(getAppErrorMessage(error));

          return;
        }
        handleAppError(error);
      });
  };

  const isUpdateAmountValid = () => {
    const parsedAmount = parseFloat(newAmount);

    return !isNaN(parsedAmount) && parsedAmount > 0;
  };

  const records = payments
    .slice()
    .sort(
      (a: InvoicePayment, b: InvoicePayment) =>
        getInvoicePaymentTimestamp(b) - getInvoicePaymentTimestamp(a)
    )
    .map(mapInvoicePaymentToRecord);

  const handleUpdateDialogOpenChange = (open: boolean) => {
    setUpdateDialogOpen(open);
    if (!open) {
      setNewAmount('');
      setUpdateAmountError(null);
    }
  };

  const handleNewAmountChange = useCallback((value: string) => {
    setUpdateAmountError(null);
    setNewAmount(value);
  }, []);

  const handlePreviewReceipt = useCallback(
    async (paymentId: string) => {
      if (!invoice) return;

      const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
      if (payment && !isPrintableInvoicePayment(payment)) {
        return;
      }
      try {
        await previewPaymentReceipt({
          invoice,
          paymentHint: payment ? { paymentId: payment.id } : { paymentId }
        });
      } catch (error) {
        console.error('Failed to preview payment receipt:', error);
      }
    },
    [invoice, payments]
  );

  const handlePreviewReceiptIntent = useCallback(
    (paymentId: string) => {
      if (!invoice) return;

      const payment = payments.find((p: InvoicePayment) => p.id === paymentId);
      if (payment && !isPrintableInvoicePayment(payment)) {
        return;
      }

      warmPaymentReceiptPreview({
        invoice,
        paymentHint: payment ? { paymentId: payment.id } : { paymentId }
      });
    },
    [invoice, payments]
  );

  return {
    t,
    records,
    hasFreshPayments,
    canDeletePayment: canRefundPayment,
    canUpdatePayment: true,
    refundDialogOpen,
    setRefundDialogOpen,
    pendingRefund,
    updateDialogOpen,
    handleUpdateDialogOpenChange,
    newAmount,
    handleNewAmountChange,
    updateAmountError,
    handleRefundClick,
    handleConfirmRefund,
    handleUpdateAmountClick,
    handleConfirmUpdateAmount,
    isUpdateAmountValid,
    handlePreviewReceipt,
    handlePreviewReceiptIntent,
    isLoading: !!props.invoice?.id && invoiceDetailQuery.isPending
  };
}
