import { beforeEach, describe, expect, test } from 'bun:test';

import { getCurrencySymbol, useCurrencyStore } from '../../stores/currency';

import { formatCurrency, parseNumeric } from './currency';

describe('currency helpers', () => {
  beforeEach(() => {
    useCurrencyStore.getState().clearActiveConversion('ILS');
  });

  test('returns the expected symbols for supported clinic currencies', () => {
    expect(getCurrencySymbol('ILS')).toBe('\u20AA');
    expect(getCurrencySymbol('USD')).toBe('$');
  });

  test('formats decimal strings using the stable clinic currency', () => {
    expect(parseNumeric('1234.5')).toBe(1234.5);
    expect(formatCurrency('1234.5')).toBe('\u20AA1,234.50');

    useCurrencyStore.getState().setStableCurrency('USD');

    expect(formatCurrency('1234.5')).toBe('$1,234.50');
  });

  test('applies optimistic conversion while a currency conversion is active', () => {
    useCurrencyStore.getState().setActiveConversion({
      conversionId: 'conversion-1',
      sourceCurrency: 'ILS',
      targetCurrency: 'USD',
      rate: '2',
      status: 'processing'
    });

    expect(getCurrencySymbol()).toBe('$');
    expect(formatCurrency('1234.5')).toBe('$2,469.00');

    useCurrencyStore.getState().clearActiveConversion('USD');

    expect(formatCurrency('1234.5')).toBe('$1,234.50');
  });
});
