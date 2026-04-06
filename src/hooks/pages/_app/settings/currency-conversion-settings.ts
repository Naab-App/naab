import { useCallback, useState } from 'react';
import {
  isSupportedClinicCurrency,
  type SupportedClinicCurrency,
} from '@/constants/pages/_app/settings/currency-conversion';
import { useCurrencyConversionDialog } from '@/hooks/pages/_app/settings/currency-conversion-dialog';
import { useCurrencyStore } from '@/stores/currency';

export type CurrencyConversionSettingsHook = ReturnType<
  typeof useCurrencyConversionSettings
>;

interface UseCurrencyConversionSettingsOptions {
  isOwner: boolean;
}

export function useCurrencyConversionSettings(
  options: UseCurrencyConversionSettingsOptions
) {
  const currentCurrency = useCurrencyStore((state) => state.currency);
  const stableCurrency = useCurrencyStore((state) => state.stableCurrency);
  const activeConversion = useCurrencyStore((state) => state.activeConversion);
  const [pendingCurrency, setPendingCurrency] =
    useState<SupportedClinicCurrency | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const canEdit = options.isOwner && !activeConversion;

  const handleCurrencyChange = useCallback(
    (value: string) => {
      if (!canEdit || !isSupportedClinicCurrency(value)) {
        return;
      }

      if (value === currentCurrency) {
        return;
      }

      setPendingCurrency(value);
      setIsDialogOpen(true);
    },
    [canEdit, currentCurrency]
  );

  const handleCloseDialog = useCallback(() => {
    setIsDialogOpen(false);
    setPendingCurrency(null);
  }, []);

  const dialog = useCurrencyConversionDialog({
    isOpen: isDialogOpen,
    onClose: handleCloseDialog,
    sourceCurrency: stableCurrency,
    targetCurrency: pendingCurrency ?? currentCurrency,
  });

  return {
    currentCurrency,
    stableCurrency,
    activeConversion,
    pendingCurrency,
    isDialogOpen,
    canEdit,
    isOwner: options.isOwner,
    dialog,
    handleCurrencyChange,
    handleCloseDialog,
  };
}
