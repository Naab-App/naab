import { ArrowsLeftRightIcon, ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { StepsDialogStep } from '@/components/dialogts/common/steps-dialog/steps-dialog-step';
import { TreatmentsTable } from '@/components/dialogts/core/payment-dialog/treatments-table';
import { Button } from '@/components/ui/button';
import { useInvoiceSummaryStep } from '@/hooks/pages/_app/sales/invoice-summary-step';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

interface InvoiceSummaryStepProps {
  paymentDialog: UsePaymentDialogHook;
  dialogTitle: string;
  billToName: string;
  invoicePatientName: string;
}

export function InvoiceSummaryStep(props: InvoiceSummaryStepProps) {
  const { t, i18n } = useTranslation();
  const invoiceSummaryStep = useInvoiceSummaryStep({
    paymentDialog: props.paymentDialog
  });
  const showBackButton = props.paymentDialog.source === 'visits';
  const billingTargetStatusLabel = props.paymentDialog.isBillingToFamilyHead
    ? t('sales.paymentDetailsDialog.billingStatusFamilyHead')
    : t('sales.paymentDetailsDialog.billingStatusPatient');

  return (
    <StepsDialogStep
      title={props.dialogTitle}
      icon={ReceiptIcon}
      nextLabel={t('sales.paymentDialog.payWithCash')}
      nextDisabled={
        props.paymentDialog.isInvoiceLoading ||
        props.paymentDialog.isUpdatingBillingPatient ||
        !props.paymentDialog.hasPayableAmount
      }
      onNext={invoiceSummaryStep.handlePayWithCash}
      showBackButton={showBackButton}
      onBack={
        showBackButton
          ? props.paymentDialog.handleBackToVisitDetails
          : undefined
      }
    >
      <div className="flex flex-col gap-4 px-6 py-4">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-border-subtle">
          <div className="min-w-0 flex-1 basis-0 overflow-hidden">
            <div className="mb-0.5 flex flex-wrap items-baseline gap-x-0 gap-y-1">
              <p className="text-xs text-text-secondary">
                {t('sales.paymentDialog.billTo')}
              </p>
              {props.paymentDialog.canToggleBillingPatient ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="text-xs font-medium text-primary min-h-0 ps-1 pe-0 py-0"
                  loading={props.paymentDialog.isUpdatingBillingPatient}
                  suffixIcon={ArrowsLeftRightIcon}
                  suffixIconProps={{
                    className: 'size-3.5 shrink-0',
                    weight: 'regular'
                  }}
                  onClick={() => {
                    void props.paymentDialog.handleToggleBillingPatient();
                  }}
                >
                  {billingTargetStatusLabel}
                </Button>
              ) : null}
            </div>
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] [&>*]:min-w-0">
              <TruncateText
                as="p"
                className="w-auto min-w-0 text-text-primary text-sm font-medium"
              >
                {props.billToName}
              </TruncateText>
            </div>
          </div>
          <div className="shrink-0 text-end">
            <p className="text-xs text-text-secondary mb-0.5">
              {t('sales.paymentDialog.billDate')}
            </p>
            <p className="text-text-primary text-sm font-medium">
              {formatDate(i18n.language, new Date())}
            </p>
          </div>
        </div>
        <TreatmentsTable treatments={props.paymentDialog.treatments} />
        <div className="flex flex-col gap-2 pt-3 border-t border-border-subtle">
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.subtotal')}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatCurrency(props.paymentDialog.subtotal)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.discount')}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatCurrency(props.paymentDialog.discount)}
            </span>
          </div>
          <div className="border-t border-t-border-dark/60 border-dashed my-0.5" />
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-text-primary">
              {t('sales.paymentDialog.total')}
            </span>
            <span className="text-sm font-bold text-text-primary">
              {formatCurrency(props.paymentDialog.total)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.successStep.totalPaid')}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatCurrency(props.paymentDialog.totalPaidAmount)}
            </span>
          </div>
          <div className="border-t border-t-border-dark/60 border-dashed my-0.5" />
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-text-primary">
              {t('sales.paymentDialog.totalRemaining')}
            </span>
            <span className="text-sm font-bold text-text-primary">
              {formatCurrency(props.paymentDialog.amountDue)}
            </span>
          </div>
        </div>
      </div>
    </StepsDialogStep>
  );
}
