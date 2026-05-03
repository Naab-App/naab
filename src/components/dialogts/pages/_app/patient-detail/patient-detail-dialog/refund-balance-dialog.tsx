import { CurrencyDollarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { RefundBalanceDialogHook } from '@/hooks/pages/_app/patient-detail/refund-balance-dialog';
import { formatCurrency, getCurrencySymbol } from '@/utils/common/currency';

interface RefundBalanceDialogProps {
  refundBalanceDialog: RefundBalanceDialogHook;
}

export function RefundBalanceDialog(props: RefundBalanceDialogProps) {
  const { t } = useTranslation();
  const { refundBalanceDialog } = props;

  return (
    <DialogWrapper
      open={refundBalanceDialog.isOpen}
      onOpenChange={refundBalanceDialog.handleOpenChange}
      title={t('patientDetail.refundBalanceDialog.title')}
      description={t('patientDetail.refundBalanceDialog.description', {
        amount: formatCurrency(refundBalanceDialog.availableBalance)
      })}
      icon={CurrencyDollarIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('patientDetail.refundBalanceDialog.confirmButton')}
      confirmType="submit"
      isLoading={refundBalanceDialog.isSubmitting}
      confirmDisabled={refundBalanceDialog.isSubmitting}
    >
      <DialogWrapperForm
        form={refundBalanceDialog.form}
        onSubmit={refundBalanceDialog.onSubmit}
      >
        <div className="grid gap-2 px-6">
          <FormField
            control={refundBalanceDialog.form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('patientDetail.refundBalanceDialog.amountLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="decimal"
                    autoComplete="off"
                    min={0}
                    max={refundBalanceDialog.availableBalance}
                    step="0.01"
                    ignoreEffectiveDir
                    placeholder={t(
                      'patientDetail.refundBalanceDialog.amountPlaceholder'
                    )}
                    suffixIcon={
                      <span className="text-sm text-text-tertiary">
                        {getCurrencySymbol()}
                      </span>
                    }
                    {...field}
                    ref={(element) => {
                      field.ref(element);
                      refundBalanceDialog.amountInputRef.current = element;
                    }}
                  />
                </FormControl>
                <p className="text-xs text-text-tertiary">
                  {t('patientDetail.refundBalanceDialog.availableBalance', {
                    amount: formatCurrency(refundBalanceDialog.availableBalance)
                  })}
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
