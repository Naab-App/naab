import { create } from 'zustand';
import type {
  ActiveClinicCurrencyConversion,
  SupportedClinicCurrency,
} from '@/constants/pages/_app/settings/currency-conversion';

export type ClinicCurrency = SupportedClinicCurrency;

const CURRENCY_SYMBOLS: Record<ClinicCurrency, string> = {
  ILS: '\u20AA',
  USD: '$',
};

const CURRENCY_LOCALE: Record<ClinicCurrency, string> = {
  ILS: 'en-IL',
  USD: 'en-US',
};

interface CurrencyState {
  currency: ClinicCurrency;
  stableCurrency: ClinicCurrency;
  activeConversion: ActiveClinicCurrencyConversion | null;
  setCurrency: (currency: ClinicCurrency) => void;
  setStableCurrency: (currency: ClinicCurrency) => void;
  setActiveConversion: (conversion: ActiveClinicCurrencyConversion) => void;
  updateActiveConversionStatus: (
    status: ActiveClinicCurrencyConversion['status']
  ) => void;
  clearActiveConversion: (nextStableCurrency?: ClinicCurrency) => void;
}

export const useCurrencyStore = create<CurrencyState>()((set) => ({
  currency: 'ILS',
  stableCurrency: 'ILS',
  activeConversion: null,
  setCurrency: (currency) =>
    set((state) => ({
      stableCurrency: currency,
      currency: state.activeConversion?.targetCurrency ?? currency,
    })),
  setStableCurrency: (currency) =>
    set((state) => ({
      stableCurrency: currency,
      currency: state.activeConversion?.targetCurrency ?? currency,
    })),
  setActiveConversion: (conversion) =>
    set({
      activeConversion: conversion,
      stableCurrency: conversion.sourceCurrency,
      currency: conversion.targetCurrency,
    }),
  updateActiveConversionStatus: (status) =>
    set((state) => ({
      activeConversion: state.activeConversion
        ? {
            ...state.activeConversion,
            status,
          }
        : null,
    })),
  clearActiveConversion: (nextStableCurrency) =>
    set((state) => {
      const stableCurrency = nextStableCurrency ?? state.stableCurrency;

      return {
        activeConversion: null,
        stableCurrency,
        currency: stableCurrency,
      };
    }),
}));

export function getActiveCurrencyConversion():
  | ActiveClinicCurrencyConversion
  | null {
  return useCurrencyStore.getState().activeConversion;
}

export function getCurrencySymbol(currency?: ClinicCurrency): string {
  const code = currency ?? useCurrencyStore.getState().currency;

  return CURRENCY_SYMBOLS[code];
}

export function getCurrencyCode(): ClinicCurrency {
  return useCurrencyStore.getState().currency;
}

export function getStableCurrencyCode(): ClinicCurrency {
  return useCurrencyStore.getState().stableCurrency;
}

export function getCurrencyLocale(currency?: ClinicCurrency): string {
  const code = currency ?? useCurrencyStore.getState().currency;

  return CURRENCY_LOCALE[code];
}
