import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type InvoiceListItem,
  type InvoicePayment,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { getErrorCode, getErrorMessage, handleError } from '@/lib/errors';
import { ERROR_CODES } from '@naab/shared/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useInvoicePermissions } from '@/hooks/common/invoice-permissions';
import { usePermissions } from '@/hooks/common/permissions';
import type { PaymentRecord } from '@/@types/pages/_app/sales/payment-record';
import { parseNumeric } from '@/utils/common/currency';
import {
  getInvoicePaymentReceiptNumber,
  getInvoicePaymentTimestamp,
  isPrintableInvoicePayment
} from '@/utils/pages/_app/sales/invoice-payment-utils';
import { previewPaymentReceiptOnDemand as previewPaymentReceipt } from '@/utils/pages/_app/sales/preview-payment-loader';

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

function useCloseDialogOnPermissionDenied(options: {
  dialogOpen: boolean;
  isAllowed: boolean;
  isPermissionsReady: boolean;
  onClose: () => void;
  deniedMessage: string;
}) {
  const toastShownRef = useRef(false);

  useEffect(() => {
    if (!options.dialogOpen) {
      toastShownRef.current = false;

      return;
    }
    if (!options.isPermissionsReady) {
      return;
    }
    if (options.isAllowed) {
      toastShownRef.current = false;

      return;
    }

    options.onClose();
    if (!toastShownRef.current) {
      toastShownRef.current = true;
      toast.error(options.deniedMessage);
    }
  }, [
    options.deniedMessage,
    options.dialogOpen,
    options.isAllowed,
    options.isPermissionsReady,
    options.onClose
  ]);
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

function findPrintablePayment(
  payments: InvoicePayment[],
  paymentId: string
): InvoicePayment | undefined {
  const payment = payments.find((entry) => entry.id === paymentId);

  return payment && isPrintableInvoicePayment(payment) ? payment : undefined;
}

function parsePaymentAmountInput(value: string): number | null {
  const parsedAmount = parseFloat(value);

  return Number.isNaN(parsedAmount) || parsedAmount <= 0 ? null : parsedAmount;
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
  const invoice = invoiceDetailQuery.data ?? props.invoice;
  const payments = invoice?.payments ?? props.payments ?? [];
  const hasFreshPayments = !!invoiceDetailQuery.data || !props.invoice?.id;
  const canRefundPayment = invoicePermissions.canRefundForDentist(
    invoice?.dentistId
  );
  const permissionDeniedMessage = t('errors.permissionDenied');

  const deletePayment = invoiceHooks.useDeleteInvoicePayment();
  const updatePaymentAmount = invoiceHooks.useUpdateInvoicePayment();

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

  const closeRefundDialog = useCallback(() => {
    setRefundDialogOpen(false);
    setPendingRefund(null);
  }, []);

  const closeUpdateDialog = useCallback(() => {
    setUpdateDialogOpen(false);
    setPendingUpdateAmount(null);
    setNewAmount('');
    setUpdateAmountError(null);
  }, []);

  useCloseDialogOnPermissionDenied({
    dialogOpen: refundDialogOpen,
    isAllowed: canRefundPayment,
    isPermissionsReady: permissions.isPermissionsReady,
    onClose: closeRefundDialog,
    deniedMessage: permissionDeniedMessage
  });

  useCloseDialogOnPermissionDenied({
    dialogOpen: updateDialogOpen,
    isAllowed: canRefundPayment,
    isPermissionsReady: permissions.isPermissionsReady,
    onClose: closeUpdateDialog,
    deniedMessage: permissionDeniedMessage
  });

  const showPermissionDeniedIfReady = () => {
    if (permissions.isPermissionsReady) {
      toast.error(permissionDeniedMessage);
    }
  };

  const requireRefundPermission = () => {
    if (canRefundPayment) {
      return true;
    }

    showPermissionDeniedIfReady();

    return false;
  };

  const handleRefundClick = (paymentId: string) => {
    if (!requireRefundPermission()) {
      return;
    }

    const payment = findPrintablePayment(payments, paymentId);
    if (!payment) {
      return;
    }

    setPendingRefund({
      paymentId,
      amount: parseNumeric(payment.amount)
    });
    setRefundDialogOpen(true);
  };

  const handleConfirmRefund = () => {
    if (!pendingRefund) {
      return;
    }
    if (!requireRefundPermission()) {
      closeRefundDialog();

      return;
    }

    const paymentId = pendingRefund.paymentId;
    closeRefundDialog();

    void deletePayment
      .mutateAsync(paymentId)
      .then(() => {
        toast.success(t('sales.table.paymentHistory.refundSuccess'));
      })
      .catch((error: unknown) => {
        handleError(error);
      });
  };

  const handleUpdateAmountClick = (paymentId: string) => {
    if (!requireRefundPermission()) {
      return;
    }

    const payment = findPrintablePayment(payments, paymentId);
    if (!payment) {
      return;
    }

    const currentAmount = parseNumeric(payment.amount);
    setPendingUpdateAmount({ paymentId, currentAmount });
    setNewAmount(String(currentAmount));
    setUpdateAmountError(null);
    setUpdateDialogOpen(true);
  };

  const handleConfirmUpdateAmount = () => {
    if (!pendingUpdateAmount) {
      return;
    }
    if (!requireRefundPermission()) {
      closeUpdateDialog();

      return;
    }

    const parsedAmount = parsePaymentAmountInput(newAmount);
    if (parsedAmount === null) {
      return;
    }

    if (
      invoice &&
      paymentEditWouldOverpayInvoice(
        invoice,
        pendingUpdateAmount.currentAmount,
        parsedAmount
      )
    ) {
      setUpdateAmountError(t('errors.code.INVOICE_OVERPAYMENT'));

      return;
    }

    const paymentId = pendingUpdateAmount.paymentId;
    closeUpdateDialog();

    void updatePaymentAmount
      .mutateAsync({
        paymentId,
        body: { amount: parsedAmount }
      })
      .then(() => {
        toast.success(t('sales.table.paymentHistory.updateAmountSuccess'));
      })
      .catch((error: unknown) => {
        if (getErrorCode(error) === ERROR_CODES.INVOICE_OVERPAYMENT) {
          toast.error(getErrorMessage(error));

          return;
        }
        handleError(error);
      });
  };

  const isUpdateAmountValid = () => parsePaymentAmountInput(newAmount) !== null;

  const records = useMemo(
    () =>
      payments
        .slice()
        .sort(
          (left, right) =>
            getInvoicePaymentTimestamp(right) - getInvoicePaymentTimestamp(left)
        )
        .map(mapInvoicePaymentToRecord),
    [payments]
  );

  const handleUpdateDialogOpenChange = (open: boolean) => {
    setUpdateDialogOpen(open);
    if (!open) {
      setPendingUpdateAmount(null);
      setNewAmount('');
      setUpdateAmountError(null);
    }
  };

  const handleRefundDialogOpenChange = (open: boolean) => {
    setRefundDialogOpen(open);
    if (!open) {
      setPendingRefund(null);
    }
  };

  const handleNewAmountChange = useCallback((value: string) => {
    setUpdateAmountError(null);
    setNewAmount(value);
  }, []);

  const handlePreviewReceipt = useCallback(
    async (paymentId: string) => {
      if (!invoice) {
        return;
      }

      const payment = findPrintablePayment(payments, paymentId);
      if (!payment) {
        return;
      }

      try {
        await previewPaymentReceipt({
          invoice,
          paymentHint: { paymentId: payment.id }
        });
      } catch {
        toast.error(t('sales.previewPaymentReceiptError'));
      }
    },
    [invoice, payments, t]
  );

  return {
    t,
    records,
    hasFreshPayments,
    refundDialogOpen,
    setRefundDialogOpen: handleRefundDialogOpenChange,
    pendingRefund,
    updateDialogOpen,
    handleUpdateDialogOpenChange,
    newAmount,
    handleNewAmountChange,
    updateAmountError,
    handleConfirmRefund,
    handleConfirmUpdateAmount,
    isUpdateAmountValid,
    handlePreviewReceipt,
    onRefund: canRefundPayment ? handleRefundClick : undefined,
    onUpdateAmount: canRefundPayment ? handleUpdateAmountClick : undefined,
    isLoading: !!props.invoice?.id && invoiceDetailQuery.isPending
  };
}

export type InvoicePaymentsExpansionRowHook = ReturnType<
  typeof useInvoicePaymentsExpansionRow
>;
