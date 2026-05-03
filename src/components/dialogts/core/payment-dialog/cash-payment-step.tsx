import { ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { VirtualNumberInput } from '@/components/common/virtual-number-input';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import { StepsDialogStep } from '@/components/dialogts/common/steps-dialog/steps-dialog-step';
import { Numpad } from '@/components/dialogts/core/payment-dialog/numpad';
import { Button } from '@/components/ui/button';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useCashPaymentStep } from '@/hooks/pages/_app/sales/cash-payment-step';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { formatCurrency } from '@/utils/common/currency';

interface CashPaymentStepProps {
  paymentDialog: UsePaymentDialogHook;
  title: string;
  mobileTitle: string;
}

export function CashPaymentStep(props: CashPaymentStepProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const { goNext } = useStepsDialog();
  const alwaysShowNumpad = useUserPreferencesStore(
    (state) => state.appearance.alwaysShowNumpad
  );

  const cashPaymentStep = useCashPaymentStep({
    paymentDialog: props.paymentDialog
  });

  const cashAmount = parseFloat(props.paymentDialog.cashAmount) || 0;
  const amountDue = props.paymentDialog.amountDue;
  const change = Math.max(0, cashAmount - amountDue);

  const handlePayClick = async () => {
    if (
      props.paymentDialog.isInvoiceLoading ||
      !props.paymentDialog.hasPayableAmount
    ) {
      return false;
    }

    const isValid = await cashPaymentStep.validate();
    if (!isValid) {
      return false;
    }
    props.paymentDialog.handlePayWithBackgroundSync();
    goNext();

    return false;
  };

  return (
    <StepsDialogStep
      title={isMobile ? props.mobileTitle : props.title}
      icon={ReceiptIcon}
      onBack={props.paymentDialog.clearPaymentMethod}
      showBackButton={false}
      hideFooter
      onNext={handlePayClick}
      nextDisabled={
        props.paymentDialog.isInvoiceLoading ||
        !props.paymentDialog.hasPayableAmount
      }
      footer={
        <div className="flex flex-row gap-2 px-6 py-5 border-t border-border-subtle">
          <Button
            type="button"
            variant="primary"
            size="xl"
            className="flex-1 text-base font-medium"
            onClick={handlePayClick}
            disabled={
              cashPaymentStep.isLoading ||
              props.paymentDialog.isInvoiceLoading ||
              !props.paymentDialog.hasPayableAmount
            }
          >
            {t('sales.paymentDialog.cashStep.pay')}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col px-6 py-6">
        <VirtualNumberInput
          currencySymbol={undefined}
          placeholder="0.00"
          hasError={cashPaymentStep.hasError}
          value={props.paymentDialog.cashAmount}
          onChange={cashPaymentStep.handleAmountChange}
          maxDecimals={2}
          maxValue={cashPaymentStep.maxAmount}
          replaceFirstDigitSessionId={
            props.paymentDialog.cashAmountReplaceSessionId
          }
        />
        <div className="flex flex-col gap-2 mt-6 pt-4 border-t border-border-subtle">
          <div className="flex justify-between items-center">
            <span className="text-md text-text-secondary">
              {t('sales.paymentDialog.cashStep.totalPayment')}
            </span>
            <span className="text-md font-medium text-text-primary">
              {formatCurrency(amountDue)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-md text-text-secondary">
              {t('sales.paymentDialog.successStep.remaining')}
            </span>
            <span className="text-md font-medium text-text-primary">
              {formatCurrency(change)}
            </span>
          </div>
        </div>
        <Numpad
          className={alwaysShowNumpad ? 'mt-6' : 'xl:hidden mt-6'}
          disabled={cashPaymentStep.isLoading}
        />
      </div>
    </StepsDialogStep>
  );
}
