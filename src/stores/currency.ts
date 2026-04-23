import { create } from 'zustand';
import type {
  ActiveClinicCurrencyConversion,
  SupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';

export type ClinicCurrency = SupportedClinicCurrency;

const CURRENCY_SYMBOLS: Record<ClinicCurrency, string> = {
  ILS: '\u20AA',
  USD: '$'
};

const CURRENCY_LOCALE: Record<ClinicCurrency, string> = {
  ILS: 'en-IL',
  USD: 'en-US'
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
    set((state) => {
      const nextCurrency = state.activeConversion?.targetCurrency ?? currency;
      if (
        state.stableCurrency === currency &&
        state.currency === nextCurrency
      ) {
        return state;
      }

      return {
        stableCurrency: currency,
        currency: nextCurrency
      };
    }),
  setStableCurrency: (currency) =>
    set((state) => {
      const nextCurrency = state.activeConversion?.targetCurrency ?? currency;
      if (
        state.stableCurrency === currency &&
        state.currency === nextCurrency
      ) {
        return state;
      }

      return {
        stableCurrency: currency,
        currency: nextCurrency
      };
    }),
  setActiveConversion: (conversion) =>
    set((state) => {
      if (
        state.activeConversion === conversion &&
        state.stableCurrency === conversion.sourceCurrency &&
        state.currency === conversion.targetCurrency
      ) {
        return state;
      }

      return {
        activeConversion: conversion,
        stableCurrency: conversion.sourceCurrency,
        currency: conversion.targetCurrency
      };
    }),
  updateActiveConversionStatus: (status) =>
    set((state) => {
      if (!state.activeConversion || state.activeConversion.status === status) {
        return state;
      }

      return {
        activeConversion: {
          ...state.activeConversion,
          status
        }
      };
    }),
  clearActiveConversion: (nextStableCurrency) =>
    set((state) => {
      const stableCurrency = nextStableCurrency ?? state.stableCurrency;
      if (
        state.activeConversion === null &&
        state.stableCurrency === stableCurrency &&
        state.currency === stableCurrency
      ) {
        return state;
      }

      return {
        activeConversion: null,
        stableCurrency,
        currency: stableCurrency
      };
    })
}));

export function getActiveCurrencyConversion(): ActiveClinicCurrencyConversion | null {
  return useCurrencyStore.getState().activeConversion;
}

export function getCurrencySymbol(currency?: ClinicCurrency): string {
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
