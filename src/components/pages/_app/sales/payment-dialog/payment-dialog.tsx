import { ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { CashPaymentStep } from './cash-payment-step';
import { PaymentSuccessStep } from './payment-success-step';
import { VisitsTable } from './visits-table';
import {
  StepsDialog,
  StepsDialogBodyWithIndexProvider,
  StepsDialogContent,
  StepsDialogStep
} from '@/components/common/steps-dialog';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import { formatDurationHumanReadable } from '@/utils/common/date-format';

interface PaymentDialogProps {
  paymentDialog: UsePaymentDialogHook;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toFixed(2);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function getPatientFullName(
  patient: { firstName: string; lastName: string } | undefined
): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

export function PaymentDialog(props: PaymentDialogProps) {
  const { t, i18n } = useTranslation();
  const invoiceNumber = props.paymentDialog.invoice?.invoiceNumber ?? '-';
  const patientName = getPatientFullName(props.paymentDialog.invoice?.patient);
  const dialogTitle = `${t('sales.paymentDialog.invoiceNumber' as never)} ${invoiceNumber}`;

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
          <StepsDialogStep
            title={dialogTitle}
            icon={ReceiptIcon}
            nextLabel={t('sales.paymentDialog.payWithCash' as never)}
            onNext={props.paymentDialog.selectCashPayment}
            showBackButton={false}
          >
            <div className="px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="flex items-start justify-between pb-3 border-b border-border-subtle">
                <div>
                  <p className="text-xs text-text-secondary mb-0.5">
                    {t('sales.paymentDialog.billTo' as never)}
                  </p>
                  <p className="text-text-primary text-sm font-medium">
                    {patientName}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-xs text-text-secondary mb-0.5">
                    {t('sales.paymentDialog.billDate' as never)}
                  </p>
                  <p className="text-text-primary text-sm font-medium">
                    {formatDate(new Date())}
                  </p>
                </div>
              </div>
              <VisitsTable visits={props.paymentDialog.visits} />
              <div className="flex flex-col gap-2 pt-3 border-t border-border-subtle">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-secondary">
                    {t('sales.paymentDialog.successStep.hoursSpent' as never)}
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
                    {t('sales.paymentDialog.subtotal' as never)}
                  </span>
                  <span className="text-sm font-medium text-text-primary">
                    {formatCurrency(props.paymentDialog.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-secondary">
                    {t('sales.paymentDialog.tax' as never)}
                  </span>
                  <span className="text-sm font-medium text-text-primary">
                    {formatCurrency(props.paymentDialog.tax)}
                  </span>
                </div>
                <div className="border-t border-t-border-dark/60 border-dashed my-0.5" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-text-primary">
                    {t('sales.paymentDialog.total' as never)}
                  </span>
                  <span className="text-sm font-bold text-text-primary">
                    {formatCurrency(props.paymentDialog.total)}
                  </span>
                </div>
              </div>
            </div>
          </StepsDialogStep>
          <CashPaymentStep
            paymentDialog={props.paymentDialog}
            title={dialogTitle}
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
