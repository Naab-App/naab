import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  CLINIC_CURRENCY_FALLBACK_RATES,
  DEFAULT_CLINIC_CONVERSION_BASE_AMOUNT,
  DEFAULT_TARGET_CLINIC_CURRENCY,
  ORIGINAL_CLINIC_CURRENCY,
  type SupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';
import type { ClinicCurrency } from '@/stores/currency';
import { useCurrencyStore } from '@/stores/currency';

interface UseCurrencyConversionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCurrency: SupportedClinicCurrency;
  onCurrencyChange: (value: string) => void;
}

interface FrankfurterRateResponse {
  rates?: Partial<Record<SupportedClinicCurrency, number>>;
}

interface ExchangeRateData {
  rate: number;
  fetchedAt: string;
}

const PRICE_INPUT_PATTERN = /^\d*\.?\d{0,3}$/;
const REFERENCE_PRICE_ILS = Number(DEFAULT_CLINIC_CONVERSION_BASE_AMOUNT);

const CONVERSION_STATUS_POLL_INTERVAL_MS = 3000;
const CONVERSION_STATUS_MAX_WAIT_MS = 10 * 60 * 1000;

type ConversionStatus = 'pending' | 'processing' | 'completed' | 'failed';

const TERMINAL_CONVERSION_STATUSES = new Set<ConversionStatus>([
  'completed',
  'failed'
]);

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function waitForConversionCompletion(
  queryClient: QueryClient,
  conversionId: string
): Promise<{
  status: ConversionStatus;
}> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < CONVERSION_STATUS_MAX_WAIT_MS) {
    const result = await queryClient.fetchQuery({
      ...api.clinics.queryOptions.currencyConversionDetail(conversionId),
      staleTime: 0
    });

    if (TERMINAL_CONVERSION_STATUSES.has(result.status as ConversionStatus)) {
      return { status: result.status as ConversionStatus };
    }

    await wait(CONVERSION_STATUS_POLL_INTERVAL_MS);
  }

  throw new Error('Timed out while waiting for conversion completion.');
}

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

function getSuggestedPriceFromRate(
  rate: number,
  _selectedCurrency: SupportedClinicCurrency
) {
  return REFERENCE_PRICE_ILS * rate;
}

function formatPriceInputValue(value: number) {
  return value.toFixed(3);
}

export function useCurrencyConversionDialog(
  props: UseCurrencyConversionDialogProps
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const onClose = props.onClose;
  const onCurrencyChange = props.onCurrencyChange;
  const selectedCurrency =
    props.selectedCurrency === ORIGINAL_CLINIC_CURRENCY
      ? DEFAULT_TARGET_CLINIC_CURRENCY
      : props.selectedCurrency;

  const createConversionMutation =
    api.clinics.hooks.useCreateCurrencyConversion();

  const [suggestedPriceInput, setSuggestedPriceInput] = useState(
    formatPriceInputValue(
      getSuggestedPriceFromRate(
        selectedCurrency === ORIGINAL_CLINIC_CURRENCY
          ? 1
          : CLINIC_CURRENCY_FALLBACK_RATES[selectedCurrency],
        selectedCurrency
      )
    )
  );

  const exchangeRateQuery = useQuery({
    queryKey: [...EXCHANGE_RATE_QUERY_KEY, selectedCurrency],
    queryFn: ({ signal }) => fetchExchangeRate(selectedCurrency, signal),
    enabled: false,
    staleTime: 5 * 60 * 1000,
    retry: 1
  });
  const { refetch: refetchExchangeRate } = exchangeRateQuery;

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    const baseRate =
      selectedCurrency === ORIGINAL_CLINIC_CURRENCY
        ? 1
        : CLINIC_CURRENCY_FALLBACK_RATES[selectedCurrency];
    const suggestion = getSuggestedPriceFromRate(baseRate, selectedCurrency);

    setSuggestedPriceInput(formatPriceInputValue(suggestion));
  }, [props.isOpen, selectedCurrency]);

  const parsedSuggestedPrice = Number(suggestedPriceInput);
  const isSuggestedPriceValid =
    suggestedPriceInput.trim().length > 0 &&
    Number.isFinite(parsedSuggestedPrice) &&
    parsedSuggestedPrice > 0;

  const handleCurrencyChange = useCallback(
    (value: string) => {
      onCurrencyChange(value);
    },
    [onCurrencyChange]
  );

  const handleSuggestedPriceChange = useCallback((value: string) => {
    if (value === '') {
      setSuggestedPriceInput(value);

      return;
    }

    if (!PRICE_INPUT_PATTERN.test(value)) {
      return;
    }

    setSuggestedPriceInput(value);
  }, []);

  const handleFetchSuggestedPrice = useCallback(async () => {
    if (selectedCurrency === ORIGINAL_CLINIC_CURRENCY) {
      const suggestedPrice = getSuggestedPriceFromRate(1, selectedCurrency);
      setSuggestedPriceInput(formatPriceInputValue(suggestedPrice));

      return;
    }

    const result = await refetchExchangeRate();
    const nextRate =
      result.data?.rate ?? CLINIC_CURRENCY_FALLBACK_RATES[selectedCurrency];
    const suggestedPrice = getSuggestedPriceFromRate(
      nextRate,
      selectedCurrency
    );

    setSuggestedPriceInput(formatPriceInputValue(suggestedPrice));
  }, [refetchExchangeRate, selectedCurrency]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose]
  );

  const handleConfirm = useCallback(() => {
    if (!isSuggestedPriceValid) return;

    const rate = String(parsedSuggestedPrice / REFERENCE_PRICE_ILS);

    onClose();

    const toastId = toast.loading(
      t('settings.clinic.currencyConversion.states.pending.title'),
      {
        description: t(
          'settings.clinic.currencyConversion.states.pending.description'
        ),
        duration: Number.POSITIVE_INFINITY
      }
    );

    createConversionMutation.mutate(
      { targetCurrency: selectedCurrency, rate },
      {
        onSuccess: (batch) => {
          void waitForConversionCompletion(queryClient, batch.id)
            .then((result) => {
              if (result.status === 'completed') {
                useCurrencyStore
                  .getState()
                  .setCurrency(selectedCurrency as ClinicCurrency);
                void queryClient.invalidateQueries({
                  queryKey: api.clinics.keys.active
                });
                void queryClient.invalidateQueries({
                  queryKey: api.invoices.keys.all
                });
                void queryClient.invalidateQueries({
                  queryKey: api.treatments.keys.all
                });
                void queryClient.invalidateQueries({
                  queryKey: api.visits.keys.all
                });
                void queryClient.invalidateQueries({
                  queryKey: api.stock.keys.all
                });
                void queryClient.invalidateQueries({
                  queryKey: api.expenses.keys.all
                });
                void queryClient.invalidateQueries({
                  queryKey: api.dashboard.keys.all
                });

                toast.success(
                  t(
                    'settings.clinic.currencyConversion.states.completed.title'
                  ),
                  {
                    id: toastId,
                    duration: 4000,
                    description: t(
                      'settings.clinic.currencyConversion.states.completed.description'
                    )
                  }
                );

                return;
              }

              toast.error(
                t('settings.clinic.currencyConversion.states.failed.title'),
                {
                  id: toastId,
                  duration: 4000,
                  description: t(
                    'settings.clinic.currencyConversion.states.failed.description'
                  )
                }
              );
            })
            .catch(() => {
              toast.error(
                t('settings.clinic.currencyConversion.states.failed.title'),
                {
                  id: toastId,
                  duration: 4000,
                  description: t(
                    'settings.clinic.currencyConversion.states.failed.description'
                  )
                }
              );
            });
        },
        onError: () => {
          toast.error(
            t('settings.clinic.currencyConversion.states.submitFailed'),
            {
              id: toastId,
              duration: 4000
            }
          );
        }
      }
    );
  }, [
    isSuggestedPriceValid,
    parsedSuggestedPrice,
    onClose,
    t,
    createConversionMutation,
    selectedCurrency,
    queryClient
  ]);

  return {
    suggestedPriceInput,
    isSuggestedPriceValid,
    isLoadingRate:
      selectedCurrency !== ORIGINAL_CLINIC_CURRENCY &&
      exchangeRateQuery.isFetching,
    isSubmitting: createConversionMutation.isPending,
    selectedCurrency,
    handleCurrencyChange,
    handleSuggestedPriceChange,
    handleFetchSuggestedPrice,
    handleOpenChange,
    handleConfirm
  };
}
