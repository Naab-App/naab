import {
  ArrowsLeftRightIcon,
  PrinterIcon,
  ReceiptIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { PaymentSuccessIcon } from '@/assets/common/payment-success-icon';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import type { UsePaymentDetailsDialogHook } from '@/hooks/pages/_app/sales/payment-details-dialog';
import { formatCurrency } from '@/utils/common/currency';
import { formatDateLong, formatTime } from '@/utils/common/date-format';
import { invoiceNumberOrDash } from '@/utils/common/format-invoice-display';

interface PaymentDetailsDialogProps {
  paymentDetailsDialog: UsePaymentDetailsDialogHook;
}

export function PaymentDetailsDialog(props: PaymentDetailsDialogProps) {
  const { t, i18n } = useTranslation();
  const invoiceNumber = invoiceNumberOrDash(
    props.paymentDetailsDialog.invoice?.invoiceNumber
  );
  const dialogTitle = `${t('sales.paymentDialog.invoiceNumber')} ${invoiceNumber}`;
  const billingTargetStatusLabel = props.paymentDetailsDialog
    .isBillingToFamilyHead
    ? t('sales.paymentDetailsDialog.billingStatusFamilyHead')
    : t('sales.paymentDetailsDialog.billingStatusPatient');

  return (
    <DialogWrapper
      open={props.paymentDetailsDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.paymentDetailsDialog.closeDialog();
        }
      }}
      title={dialogTitle}
      icon={ReceiptIcon}
      isLoading={props.paymentDetailsDialog.isLoading}
      showContentLoadingOverlay
      hideFooter
      footer={
        <div className="flex items-center gap-3 px-6 py-5 border-t border-border-subtle">
          <Button
            type="button"
            variant="outline"
            className="flex-1 text-base"
            size="xl"
            onClick={() => {
              void props.paymentDetailsDialog.handlePrintReceipt();
            }}
          >
            {props.paymentDetailsDialog.isPrinting ? (
              <LoadingSpinner size="xxs" removePadding />
            ) : (
              <PrinterIcon className="size-5" weight="duotone" />
            )}
            {t('sales.paymentDetailsDialog.printReceipt')}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 px-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="flex flex-col gap-y-3.5 items-center">
            <PaymentSuccessIcon size={70} />
            <h2 className="text-xl font-semibold text-text-primary">
              {t('sales.paymentDetailsDialog.title')}
            </h2>
          </div>
          <div className="flex flex-col items-center gap-1">
            <p className="text-2xl font-bold text-text-primary">
              {formatCurrency(props.paymentDetailsDialog.paidAmount)}
            </p>
            <p className="text-sm text-text-secondary">
              {t('sales.paymentDetailsDialog.datePrefix')}{' '}
              {formatDateLong(i18n.language, props.paymentDetailsDialog.paidAt)}
              {props.paymentDetailsDialog.showPaidAtTime
                ? ` ${formatTime(i18n.language, props.paymentDetailsDialog.paidAt)}`
                : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 border rounded-xl px-4 py-3">
          <p className="text-sm font-medium text-text-primary">
            {t('sales.paymentDetailsDialog.paymentDetails')}
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-start gap-3">
              <div className="flex shrink-0 flex-wrap items-baseline gap-x-0 gap-y-1">
                <span className="text-sm text-text-secondary">
                  {t('sales.paymentDialog.billTo')}
                </span>
                {props.paymentDetailsDialog.canToggleBillingPatient ? (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="text-xs font-medium text-primary min-h-0 ps-1 pe-0 py-0"
                    loading={
                      props.paymentDetailsDialog.isUpdatingBillingPatient
                    }
                    suffixIcon={ArrowsLeftRightIcon}
                    suffixIconProps={{
                      className: 'size-3.5 shrink-0',
                      weight: 'regular'
                    }}
                    onClick={() => {
                      void props.paymentDetailsDialog.handleToggleBillingPatient();
                    }}
                  >
                    {billingTargetStatusLabel}
                  </Button>
                ) : null}
              </div>
              <TruncateText
                as="p"
                className="min-w-0 max-w-fit text-sm font-medium text-text-primary text-end"
              >
                {props.paymentDetailsDialog.billToName}
              </TruncateText>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.subtotal')}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(props.paymentDetailsDialog.subtotal)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.discount')}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(props.paymentDetailsDialog.discount)}
              </span>
            </div>
            <div className="border-t border-t-border-dark/60 border-dashed my-1" />
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-text-primary">
                {t('sales.paymentDialog.total')}
              </span>
              <span className="text-sm font-bold text-text-primary">
                {formatCurrency(props.paymentDetailsDialog.total)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </DialogWrapper>
  );
}
