import { useCallback, useState } from 'react';

import {
  isSupportedClinicCurrency,
  type SupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';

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

  return {
    selectedCurrency,
    isDialogOpen,
    handleCurrencyChange,
    handleOpenDialog,
    handleCloseDialog
  };
}
