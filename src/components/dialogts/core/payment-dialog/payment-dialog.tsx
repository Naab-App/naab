import { useTranslation } from 'react-i18next';
import { StepsDialog } from '@/components/dialogts/common/steps-dialog/steps-dialog';
import { StepsDialogBodyWithIndexProvider } from '@/components/dialogts/common/steps-dialog/steps-dialog-body-with-index-provider';
import { StepsDialogContent } from '@/components/dialogts/common/steps-dialog/steps-dialog-content';
import { CashPaymentStep } from '@/components/dialogts/core/payment-dialog/cash-payment-step';
import { InvoiceSummaryStep } from '@/components/dialogts/core/payment-dialog/invoice-summary-step';
import { PaymentSuccessStep } from '@/components/dialogts/core/payment-dialog/payment-success-step';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import { invoiceNumberOrDash } from '@/utils/common/format-invoice-display';

interface PaymentDialogProps {
  paymentDialog: UsePaymentDialogHook;
}

export function PaymentDialog(props: PaymentDialogProps) {
  const { t } = useTranslation();
  const invoiceNumber = invoiceNumberOrDash(
    props.paymentDialog.invoice?.invoiceNumber
  );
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
      <StepsDialogContent className="md:max-w-[500px]" showCloseButton>
        <StepsDialogBodyWithIndexProvider>
          <InvoiceSummaryStep
            paymentDialog={props.paymentDialog}
            dialogTitle={dialogTitle}
            billToName={props.paymentDialog.billToName}
            invoicePatientName={props.paymentDialog.invoicePatientName}
            isBillingToFamilyHead={props.paymentDialog.isBillingToFamilyHead}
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
