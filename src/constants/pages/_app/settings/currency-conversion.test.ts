import { describe, expect, test } from 'bun:test';

import {
  isValidCurrencyConversionRate,
  mapBatchToActiveClinicCurrencyConversion
} from './currency-conversion';

describe('currency conversion settings helpers', () => {
  test('accepts valid decimal conversion rates', () => {
    expect(isValidCurrencyConversionRate('1')).toBe(true);
    expect(isValidCurrencyConversionRate('1.25')).toBe(true);
    expect(isValidCurrencyConversionRate('0.000000000001')).toBe(true);
  });

  test('rejects invalid conversion rates', () => {
    expect(isValidCurrencyConversionRate('0')).toBe(false);
    expect(isValidCurrencyConversionRate('-1')).toBe(false);
    expect(isValidCurrencyConversionRate('1.1234567890123')).toBe(false);
    expect(isValidCurrencyConversionRate('1234567890123456789012345678901')).toBe(
      false
    );
    expect(isValidCurrencyConversionRate('abc')).toBe(false);
  });

  test('maps supported batches into active conversion state', () => {
    expect(
      mapBatchToActiveClinicCurrencyConversion({
        id: 'batch-1',
        fromCurrency: 'ILS',
        toCurrency: 'USD',
        rate: '2',
        status: 'pending'
      })
    ).toEqual({
      conversionId: 'batch-1',
      sourceCurrency: 'ILS',
      targetCurrency: 'USD',
      rate: '2',
      status: 'pending'
    });

    expect(
      mapBatchToActiveClinicCurrencyConversion({
        id: 'batch-2',
        fromCurrency: 'EUR',
        toCurrency: 'USD',
        rate: '2',
        status: 'pending'
      })
    ).toBeNull();
  });
});
