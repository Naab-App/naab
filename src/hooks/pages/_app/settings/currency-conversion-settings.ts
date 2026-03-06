import { useCallback, useState } from 'react';
import {
  type SupportedClinicCurrency,
  isSupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';
import { useCurrencyConversionDialog } from '@/hooks/pages/_app/settings/currency-conversion-dialog';

export type CurrencyConversionSettingsHook = ReturnType<
  typeof useCurrencyConversionSettings
>;

export function useCurrencyConversionSettings() {
  const [selectedCurrency, setSelectedCurrency] =
    useState<SupportedClinicCurrency>('ILS');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleCurrencyChange = useCallback((value: string) => {
    if (!isSupportedClinicCurrency(value)) {
      return;
    }

    setSelectedCurrency(value);
  }, []);

  const handleOpenDialog = useCallback(() => {
    setIsDialogOpen(true);
  }, []);

  const handleCloseDialog = useCallback(() => {
    setIsDialogOpen(false);
  }, []);
  const dialog = useCurrencyConversionDialog({
    isOpen: isDialogOpen,
    onClose: handleCloseDialog,
    selectedCurrency,
    onCurrencyChange: handleCurrencyChange
  });

  return {
    selectedCurrency,
    isDialogOpen,
    dialog,
    handleCurrencyChange,
    handleOpenDialog,
    handleCloseDialog
  };
}
