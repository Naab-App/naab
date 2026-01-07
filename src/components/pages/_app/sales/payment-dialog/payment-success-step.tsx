import { useCallback, useState } from 'react';

import { PrinterIcon, ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { PaymentSuccessIcon } from '@/assets/common/payment-success-icon';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { StepsDialogStep } from '@/components/common/steps-dialog';
import { Button } from '@/components/ui/button';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';
import { formatDurationHumanReadable } from '@/utils/common/date-format';

interface PaymentSuccessStepProps {
  paymentDialog: UsePaymentDialogHook;
  title: string;
}

function formatCurrency(amount: number): string {
  return '₪' + amount.toFixed(2);
}

function formatDate(date: Date, locale: string): string {
  return date.toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function PaymentSuccessStep(props: PaymentSuccessStepProps) {
  const { t, i18n } = useTranslation();
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrintReceipt = useCallback(async () => {
    setIsPrinting(true);
    try {
      await props.paymentDialog.handlePrintReceipt();
    } finally {
      setIsPrinting(false);
    }
  }, [props.paymentDialog]);

  return (
    <StepsDialogStep
      title={props.title}
      icon={ReceiptIcon}
      hideFooter
      preventBack
      footer={
        <div className="flex items-center gap-3 px-6 py-5 border-t border-border-subtle">
          <Button
            type="button"
            variant="outline"
            className="flex-1 text-base"
            size="xl"
            onClick={handlePrintReceipt}
            disabled={isPrinting}
          >
            {isPrinting ? (
              <LoadingSpinner size="xxs" removePadding />
            ) : (
              <PrinterIcon className="size-5" weight="duotone" />
            )}
            {t('sales.paymentDialog.successStep.printReceipt' as never)}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 px-6 py-5">
        <div className="flex flex-col items-center text-center gap-3.5">
          <div className="flex flex-col gap-y-3.5 items-center">
            <PaymentSuccessIcon size={70} />
            <h2 className="text-xl font-semibold text-text-primary">
              {t('sales.paymentDialog.successStep.title' as never)}
            </h2>
          </div>
          <div className="flex flex-col items-center gap-1">
            <p className="text-2xl font-bold text-text-primary">
              {formatCurrency(
                Math.min(
                  props.paymentDialog.paymentResult?.amountReceived ?? 0,
                  props.paymentDialog.total
                )
              )}
            </p>
            <p className="text-sm text-text-secondary">
              {t('sales.paymentDialog.successStep.datePrefix' as never)}{' '}
              {formatDate(
                props.paymentDialog.paymentResult?.paidAt ?? new Date(),
                i18n.language
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 border rounded-xl px-4 py-3">
          <p className="text-sm font-medium text-text-primary">
            {t('sales.paymentDialog.successStep.paymentDetails' as never)}
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.successStep.hoursSpent' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatDurationHumanReadable(150, i18n.language as 'ar' | 'en')}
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

            <div className="border-t border-t-border-dark/60 border-dashed my-1" />

            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-text-primary">
                {t('sales.paymentDialog.total' as never)}
              </span>
              <span className="text-sm font-bold text-text-primary">
                {formatCurrency(props.paymentDialog.total)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.successStep.totalPaid' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(
                  props.paymentDialog.paymentResult?.amountReceived ??
                    props.paymentDialog.total
                )}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.successStep.remaining' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(
                  props.paymentDialog.paymentResult?.changeMoney ?? 0
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </StepsDialogStep>
  );
}
