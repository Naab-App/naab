import { ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { StepsDialogStep } from '@/components/common/steps-dialog';
import { VirtualNumberInput } from '@/components/common/virtual-number-input';
import { useBreakpoint } from '@/hooks/common';
import {
  type UsePaymentDialogHook,
  useCashPaymentStep
} from '@/hooks/pages/_app/sales';
import { formatCurrency } from '@/utils/common';

import { Numpad } from './numpad';

interface CashPaymentStepProps {
  paymentDialog: UsePaymentDialogHook;
  title: string;
  mobileTitle: string;
}

export function CashPaymentStep(props: CashPaymentStepProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();

  const cashPaymentStep = useCashPaymentStep({
    paymentDialog: props.paymentDialog
  });

  const cashAmount = parseFloat(props.paymentDialog.cashAmount) || 0;
  const total = props.paymentDialog.total;
  const change = Math.max(0, cashAmount - total);

  return (
    <StepsDialogStep
      title={isMobile ? props.mobileTitle : props.title}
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
          value={props.paymentDialog.cashAmount}
          onChange={cashPaymentStep.handleAmountChange}
          maxDecimals={2}
          maxValue={cashPaymentStep.maxAmount}
        />
        <Numpad
          className="xl:hidden mt-6"
          disabled={cashPaymentStep.isLoading}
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
