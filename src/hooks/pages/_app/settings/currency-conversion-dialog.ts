import { useCallback, useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  CLINIC_CURRENCY_FALLBACK_RATES,
  DEFAULT_CLINIC_CONVERSION_BASE_AMOUNT,
  type SupportedClinicCurrency,
  USD_RECOMMENDATION_BUFFER,
  USD_RECOMMENDATION_ROUNDING_STEP
} from '@/constants/pages/_app/settings/currency-conversion';

interface UseCurrencyConversionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCurrency: SupportedClinicCurrency;
}

interface FrankfurterRateResponse {
  rates?: Partial<Record<SupportedClinicCurrency, number>>;
}

interface ExchangeRateData {
  rate: number;
  fetchedAt: string;
}

const BASE_AMOUNT_PATTERN = /^\d*\.?\d{0,2}$/;

const EXCHANGE_RATE_QUERY_KEY = [
  'settings',
  'clinic-currency-conversion-rate'
] as const;

export type CurrencyConversionDialogHook = ReturnType<
  typeof useCurrencyConversionDialog
>;

async function fetchExchangeRate(
  selectedCurrency: SupportedClinicCurrency,
  signal: AbortSignal
): Promise<ExchangeRateData> {
  const response = await fetch(
    `https://api.frankfurter.app/latest?from=ILS&to=${selectedCurrency}`,
    {
      signal
    }
  );

  if (!response.ok) {
    throw new Error('Failed to fetch exchange rate');
  }

  const payload = (await response.json()) as FrankfurterRateResponse;
  const rate = payload.rates?.[selectedCurrency];

  if (!rate || !Number.isFinite(rate)) {
    throw new Error('Exchange rate is unavailable');
  }

  return {
    rate,
    fetchedAt: new Date().toISOString()
  };
}

function formatCurrencyAmount(
  amount: number,
  selectedCurrency: SupportedClinicCurrency,
  language: string
) {
  const locale =
    selectedCurrency === 'ILS'
      ? language.startsWith('ar')
        ? 'ar-IL'
        : 'en-IL'
      : 'en-US';

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: selectedCurrency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

function getRecommendedAmount(
  convertedAmount: number,
  selectedCurrency: SupportedClinicCurrency
) {
  if (selectedCurrency !== 'USD') {
    return convertedAmount;
  }

  const bufferedAmount = convertedAmount * (1 + USD_RECOMMENDATION_BUFFER);
  return (
    Math.ceil(bufferedAmount / USD_RECOMMENDATION_ROUNDING_STEP) *
    USD_RECOMMENDATION_ROUNDING_STEP
  );
}

export function useCurrencyConversionDialog(
  props: UseCurrencyConversionDialogProps
) {
  const { i18n } = useTranslation();
  const onClose = props.onClose;
  const selectedCurrency = props.selectedCurrency;
  const [baseAmountInput, setBaseAmountInput] = useState(
    DEFAULT_CLINIC_CONVERSION_BASE_AMOUNT
  );

  const exchangeRateQuery = useQuery({
    queryKey: [...EXCHANGE_RATE_QUERY_KEY, selectedCurrency],
    queryFn: ({ signal }) => fetchExchangeRate(selectedCurrency, signal),
    enabled: props.isOpen && selectedCurrency !== 'ILS',
    staleTime: 5 * 60 * 1000,
    retry: 1
  });

  const parsedBaseAmount = Number(baseAmountInput);
  const isBaseAmountValid =
    baseAmountInput.trim().length > 0 &&
    Number.isFinite(parsedBaseAmount) &&
    parsedBaseAmount > 0;
  const baseAmount = isBaseAmountValid ? parsedBaseAmount : 0;

  const effectiveRate =
    selectedCurrency === 'ILS'
      ? 1
      : (exchangeRateQuery.data?.rate ??
        CLINIC_CURRENCY_FALLBACK_RATES[selectedCurrency]);

  const convertedAmount = baseAmount * effectiveRate;
  const recommendedAmount = getRecommendedAmount(
    convertedAmount,
    selectedCurrency
  );
  const recommendationDelta = recommendedAmount - convertedAmount;

  const isUsingFallbackRate =
    selectedCurrency !== 'ILS' &&
    !exchangeRateQuery.isPending &&
    !exchangeRateQuery.data;

  const lastUpdatedLabel = useMemo(() => {
    if (!exchangeRateQuery.data?.fetchedAt) {
      return null;
    }

    return new Date(exchangeRateQuery.data.fetchedAt).toLocaleTimeString(
      i18n.language.startsWith('ar') ? 'ar' : 'en-US',
      {
        hour: '2-digit',
        minute: '2-digit'
      }
    );
  }, [exchangeRateQuery.data?.fetchedAt, i18n.language]);

  const formattedBaseAmount = useMemo(() => {
    return formatCurrencyAmount(baseAmount, 'ILS', i18n.language);
  }, [baseAmount, i18n.language]);

  const formattedConvertedAmount = useMemo(() => {
    return formatCurrencyAmount(
      convertedAmount,
      selectedCurrency,
      i18n.language
    );
  }, [convertedAmount, selectedCurrency, i18n.language]);

  const formattedRecommendedAmount = useMemo(() => {
    return formatCurrencyAmount(
      recommendedAmount,
      selectedCurrency,
      i18n.language
    );
  }, [recommendedAmount, selectedCurrency, i18n.language]);

  const formattedRecommendationDelta = useMemo(() => {
    if (recommendationDelta <= 0) {
      return null;
    }

    return formatCurrencyAmount(
      recommendationDelta,
      selectedCurrency,
      i18n.language
    );
  }, [recommendationDelta, selectedCurrency, i18n.language]);

  const formattedRate = useMemo(() => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4
    }).format(effectiveRate);
  }, [effectiveRate]);

  const handleBaseAmountChange = useCallback((value: string) => {
    if (value === '') {
      setBaseAmountInput(value);
      return;
    }

    if (!BASE_AMOUNT_PATTERN.test(value)) {
      return;
    }

    setBaseAmountInput(value);
  }, []);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose]
  );

  const handleRefetchRate = useCallback(() => {
    if (selectedCurrency === 'ILS') {
      return;
    }

    void exchangeRateQuery.refetch();
  }, [exchangeRateQuery, selectedCurrency]);

  return {
    baseAmountInput,
    baseAmount,
    isBaseAmountValid,
    isLoadingRate: selectedCurrency !== 'ILS' && exchangeRateQuery.isPending,
    isErrorRate: exchangeRateQuery.isError,
    isUsingFallbackRate,
    selectedCurrency,
    convertedAmount,
    recommendedAmount,
    formattedBaseAmount,
    formattedConvertedAmount,
    formattedRecommendedAmount,
    formattedRecommendationDelta,
    formattedRate,
    lastUpdatedLabel,
    handleBaseAmountChange,
    handleOpenChange,
    handleRefetchRate
  };
}
