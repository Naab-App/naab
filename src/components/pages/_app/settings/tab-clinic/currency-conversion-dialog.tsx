import {
  ArrowsClockwiseIcon,
  ArrowsLeftRightIcon,
  CurrencyDollarIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { TARGET_CLINIC_CURRENCIES } from '@/constants/pages/_app/settings/currency-conversion';
import { useCurrencyConversionDialog } from '@/hooks/pages/_app/settings/currency-conversion-dialog';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';

interface CurrencyConversionDialogProps {
  currencyConversion: CurrencyConversionSettingsHook;
}

export function CurrencyConversionDialog(props: CurrencyConversionDialogProps) {
  const { t } = useTranslation();
  const originalAmountText = t(
    'settings.clinic.currencyConversion.dialog.originalAmountValue'
  );
  const currencyConversionDialog = useCurrencyConversionDialog({
    isOpen: props.currencyConversion.isDialogOpen,
    onClose: props.currencyConversion.handleCloseDialog,
    selectedCurrency: props.currencyConversion.selectedCurrency,
    onCurrencyChange: props.currencyConversion.handleCurrencyChange
  });

  return (
    <DialogWrapper
      open={props.currencyConversion.isDialogOpen}
      onOpenChange={currencyConversionDialog.handleOpenChange}
      title={t('settings.clinic.currencyConversion.dialog.title')}
      icon={CurrencyDollarIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.save')}
      onConfirm={currencyConversionDialog.handleConfirm}
      confirmDisabled={!currencyConversionDialog.isSuggestedPriceValid}
    >
      <div className="px-6 flex flex-col gap-4">
        <div className="flex flex-col gap-2.5">
          <Label htmlFor="clinic-currency-conversion-target">
            {t(
              'settings.clinic.currencyConversion.dialog.targetCurrencyLabel',
              {
                defaultValue: 'Switch to'
              }
            )}
          </Label>
          <Select
            value={currencyConversionDialog.selectedCurrency}
            onValueChange={currencyConversionDialog.handleCurrencyChange}
          >
            <SelectTrigger
              id="clinic-currency-conversion-target"
              className="w-full"
            >
              <SelectValue
                placeholder={t(
                  `settings.clinic.currencyConversion.currencies.${currencyConversionDialog.selectedCurrency}`
                )}
              />
            </SelectTrigger>
            <SelectContent>
              {TARGET_CLINIC_CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {t(
                    `settings.clinic.currencyConversion.currencies.${currency}`
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2.5 pb-1">
          <Label htmlFor="clinic-currency-conversion-target-amount">
            {t('settings.clinic.currencyConversion.dialog.suggestedPriceLabel')}
          </Label>
          <div className="grid grid-cols-1 items-center gap-2 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <Input
              id="clinic-currency-conversion-original-amount"
              readOnly
              value={originalAmountText}
              className="bg-background-surface"
              aria-label={originalAmountText}
            />
            <div className="mx-auto flex size-8 items-center justify-center rounded-full border border-border-subtle bg-background-surface text-text-tertiary">
              <ArrowsLeftRightIcon weight="duotone" className="size-4" />
            </div>
            <Input
              id="clinic-currency-conversion-target-amount"
              type="number"
              min={0}
              step={0.001}
              value={currencyConversionDialog.suggestedPriceInput}
              onChange={(event) =>
                currencyConversionDialog.handleSuggestedPriceChange(
                  event.target.value
                )
              }
              aria-invalid={!currencyConversionDialog.isSuggestedPriceValid}
              suffixIcon={
                <Button
                  type="button"
                  variant="ghost"
                  size="equal"
                  className="size-7"
                  onClick={currencyConversionDialog.handleFetchSuggestedPrice}
                  loading={currencyConversionDialog.isLoadingRate}
                  prefixIcon={ArrowsClockwiseIcon}
                  prefixIconProps={{ weight: 'bold', className: 'size-4' }}
                  aria-label={t(
                    'settings.clinic.currencyConversion.dialog.fetchLiveAction'
                  )}
                />
              }
            />
          </div>
        </div>
      </div>
    </DialogWrapper>
  );
}
