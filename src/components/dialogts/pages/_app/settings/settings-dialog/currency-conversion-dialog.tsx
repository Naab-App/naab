import { CurrencyDollarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';

interface CurrencyConversionDialogProps {
  currencyConversion: CurrencyConversionSettingsHook;
}

export function CurrencyConversionDialog(props: CurrencyConversionDialogProps) {
  const { t } = useTranslation();
  const dialog = props.currencyConversion.dialog;

  return (
    <DialogWrapper
      open={props.currencyConversion.isDialogOpen}
      onOpenChange={dialog.handleOpenChange}
      title={t('settings.clinic.currencyConversion.dialog.title')}
      icon={CurrencyDollarIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t(
        'settings.clinic.currencyConversion.dialog.confirmAction'
      )}
      onConfirm={dialog.handleConfirm}
      confirmDisabled={
        dialog.isSubmitting || dialog.rateInput.trim().length === 0
      }
      isLoading={dialog.isSubmitting}
    >
      <div className="flex flex-col gap-2.5 px-6 pb-1">
        <Label htmlFor="clinic-currency-conversion-rate">
          {t('settings.clinic.currencyConversion.dialog.multiplierLabel')}
        </Label>
        <Input
          id="clinic-currency-conversion-rate"
          type="text"
          inputMode="decimal"
          value={dialog.rateInput}
          onChange={(event) => dialog.handleRateChange(event.target.value)}
          placeholder={t(
            'settings.clinic.currencyConversion.dialog.multiplierPlaceholder'
          )}
          data-invalid={dialog.rateSubmitInvalid}
        />
        {dialog.rateSubmitInvalid ? (
          <p className="text-xs text-error">
            {t('settings.clinic.currencyConversion.dialog.invalidRate')}
          </p>
        ) : null}
      </div>
    </DialogWrapper>
  );
}
