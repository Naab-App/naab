export type CurrencyConversionStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed';

export type SupportedClinicCurrency = 'ILS' | 'USD';

export interface ActiveClinicCurrencyConversion {
  conversionId: string;
  sourceCurrency: SupportedClinicCurrency;
  targetCurrency: SupportedClinicCurrency;
  rate: string;
  status: CurrencyConversionStatus;
}

export interface CurrencyConversionBatchLike {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  status: string;
}
