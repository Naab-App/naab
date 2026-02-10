import { ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  StepsDialog,
  StepsDialogBodyWithIndexProvider,
  StepsDialogContent,
  StepsDialogStep
} from '@/components/common/steps-dialog';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import {
  formatCurrency,
  formatDate,
  formatDurationHumanReadable
} from '@/utils/common';

import { CashPaymentStep } from './cash-payment-step';
import { PaymentSuccessStep } from './payment-success-step';
import { TreatmentsTable } from './treatments-table';

interface PaymentDialogProps {
  paymentDialog: UsePaymentDialogHook;
}

function getPatientFullName(
  patient: { firstName: string; lastName: string } | undefined
): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

interface InvoiceSummaryStepProps {
  paymentDialog: UsePaymentDialogHook;
  dialogTitle: string;
  patientName: string;
}

function InvoiceSummaryStep(props: InvoiceSummaryStepProps) {
  const { t, i18n } = useTranslation();
  const showBackButton = props.paymentDialog.source === 'visits';

  return (
    <StepsDialogStep
      title={props.dialogTitle}
      icon={ReceiptIcon}
      nextLabel={t('sales.paymentDialog.payWithCash')}
      onNext={() => {
        props.paymentDialog.selectCashPayment();
        return undefined;
      }}
      showBackButton={showBackButton}
      onBack={
        showBackButton
          ? props.paymentDialog.handleBackToVisitDetails
          : undefined
      }
    >
      <div className="flex flex-col gap-4 px-6 py-4 max-h-[70vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-3 border-b border-border-subtle">
          <div>
            <p className="text-xs text-text-secondary mb-0.5">
              {t('sales.paymentDialog.billTo')}
            </p>
            <p className="text-text-primary text-sm font-medium">
              {props.patientName}
            </p>
          </div>
          <div className="text-end">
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
              {t('sales.paymentDialog.successStep.hoursSpent')}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatDurationHumanReadable(
                props.paymentDialog.totalDurationMinutes,
                i18n.language as 'ar' | 'en'
              )}
            </span>
          </div>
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
              {t('sales.paymentDialog.tax')}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatCurrency(props.paymentDialog.tax)}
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
        </div>
      </div>
    </StepsDialogStep>
  );
}

export function PaymentDialog(props: PaymentDialogProps) {
  const { t } = useTranslation();
  const invoiceNumber = props.paymentDialog.invoice?.invoiceNumber ?? '-';
  const patientName = getPatientFullName(props.paymentDialog.invoice?.patient);
  const dialogTitle = `${t('sales.paymentDialog.invoiceNumber')} ${invoiceNumber}`;

  return (
    <StepsDialog
      key={props.paymentDialog.invoice?.id ?? 'payment-dialog'}
      defaultStep={props.paymentDialog.defaultStep}
      open={props.paymentDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.paymentDialog.closeDialog();
        }
      }}
    >
      <StepsDialogContent className="sm:max-w-[500px]" showCloseButton>
        <StepsDialogBodyWithIndexProvider>
          <InvoiceSummaryStep
            paymentDialog={props.paymentDialog}
            dialogTitle={dialogTitle}
            patientName={patientName}
          />
          <CashPaymentStep
            paymentDialog={props.paymentDialog}
            title={dialogTitle}
            mobileTitle={t('sales.paymentDialog.cashPayment')}
          />
          <PaymentSuccessStep
            paymentDialog={props.paymentDialog}
            title={dialogTitle}
          />
        </StepsDialogBodyWithIndexProvider>
      </StepsDialogContent>
    </StepsDialog>
  );
}
