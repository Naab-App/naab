import { ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { StepsDialogStep } from '@/components/common/steps-dialog';
import { VirtualNumberInput } from '@/components/common/virtual-number-input';
import {
  useCashPaymentStep,
  type UsePaymentDialogHook
} from '@/hooks/pages/_app/sales';

interface CashPaymentStepProps {
  paymentDialog: UsePaymentDialogHook;
  title: string;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
}

export function CashPaymentStep(props: CashPaymentStepProps) {
  const { t } = useTranslation();

  const cashPaymentStep = useCashPaymentStep({
    paymentDialog: props.paymentDialog
  });

  const cashAmount = parseFloat(props.paymentDialog.cashAmount) || 0;
  const total = props.paymentDialog.total;
  const change = Math.max(0, cashAmount - total);

  return (
    <StepsDialogStep
      title={props.title}
      icon={ReceiptIcon}
      onBack={props.paymentDialog.clearPaymentMethod}
      nextLabel={t('sales.paymentDialog.cashStep.pay' as never)}
      onNext={cashPaymentStep.handleSubmit}
      showBackButton={false}
      isLoading={cashPaymentStep.isLoading}
      nextDisabled={cashPaymentStep.isLoading}
    >
      <div className="flex flex-col px-6 py-6">
        <VirtualNumberInput
          currencySymbol="₪"
          placeholder="0.00"
          hasError={cashPaymentStep.hasError}
          value="0"
          onChange={cashPaymentStep.handleAmountChange}
          maxDecimals={2}
          maxValue={cashPaymentStep.maxAmount}
        />
        <div className="flex flex-col gap-2 mt-6 pt-4 border-t border-border-subtle">
          <div className="flex justify-between items-center">
            <span className="text-md text-text-secondary">
              {t('sales.paymentDialog.cashStep.totalPayment' as never)}
            </span>
            <span className="text-md font-medium text-text-primary">
              {formatCurrency(total)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-md text-text-secondary">
              {t('sales.paymentDialog.successStep.remaining' as never)}
            </span>
            <span className="text-md font-medium text-text-primary">
              {formatCurrency(change)}
            </span>
          </div>
        </div>
      </div>
    </StepsDialogStep>
  );
}
