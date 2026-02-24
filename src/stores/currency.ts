import { create } from 'zustand';

export type ClinicCurrency = 'ILS' | 'USD';

const CURRENCY_SYMBOLS: Record<ClinicCurrency, string> = {
  ILS: '₪',
  USD: '$'
};

const CURRENCY_LOCALE: Record<ClinicCurrency, string> = {
  ILS: 'en-IL',
  USD: 'en-US'
};

interface CurrencyState {
  currency: ClinicCurrency;
  setCurrency: (currency: ClinicCurrency) => void;
}

export const useCurrencyStore = create<CurrencyState>()((set) => ({
  currency: 'ILS',
  setCurrency: (currency) => set({ currency })
}));

export function getCurrencySymbol(
  currency?: ClinicCurrency
): string {
  const code = currency ?? useCurrencyStore.getState().currency;

  return CURRENCY_SYMBOLS[code];
}

export function getCurrencyCode(): ClinicCurrency {
  return useCurrencyStore.getState().currency;
}

export function getCurrencyLocale(currency?: ClinicCurrency): string {
  const code = currency ?? useCurrencyStore.getState().currency;

  return CURRENCY_LOCALE[code];
}
