import { useTranslation } from 'react-i18next';
import { StepsDialog } from '@/components/dialogts/common/steps-dialog/steps-dialog';
import { StepsDialogBodyWithIndexProvider } from '@/components/dialogts/common/steps-dialog/steps-dialog-body-with-index-provider';
import { StepsDialogContent } from '@/components/dialogts/common/steps-dialog/steps-dialog-content';
import { CashPaymentStep } from '@/components/dialogts/pages/_app/sales/payment-dialog/cash-payment-step';
import { InvoiceSummaryStep } from '@/components/dialogts/pages/_app/sales/payment-dialog/invoice-summary-step';
import { PaymentSuccessStep } from '@/components/dialogts/pages/_app/sales/payment-dialog/payment-success-step';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

interface PaymentDialogProps {
  paymentDialog: UsePaymentDialogHook;
}

function getPatientFullName(
  patient: { firstName: string; lastName: string } | undefined
): string {
  if (!patient) return '-';

  return `${patient.firstName} ${patient.lastName}`.trim();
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
