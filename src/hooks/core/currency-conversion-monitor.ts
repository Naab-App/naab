import { useCallback, useEffect, useRef } from 'react';
import { api } from '@/lib/app-data';
import type { CurrencyConversionBatchResponse } from '@/lib/domain-types/clinics';
import {
  CURRENCY_CONVERSION_STATUS_MAX_WAIT_MS,
  CURRENCY_CONVERSION_STATUS_POLL_INTERVAL_MS,
  refreshClinicCurrencyQueries
} from '@/lib/currency-conversion';
import { useQueryClient } from '@/lib/react-query-compat';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  isCurrencyConversionStatus,
  isSupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';
import { useCurrencyStore } from '@/stores/currency';

export function useCurrencyConversionMonitor() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const activeConversion = useCurrencyStore((state) => state.activeConversion);
  const updateActiveConversionStatus = useCurrencyStore(
    (state) => state.updateActiveConversionStatus
  );
  const clearActiveConversion = useCurrencyStore(
    (state) => state.clearActiveConversion
  );
  const trackedStartTimesRef = useRef<Record<string, number>>({});
  const handledTerminalConversionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeConversion) {
      handledTerminalConversionRef.current = null;

      return;
    }

    trackedStartTimesRef.current[activeConversion.conversionId] ??= Date.now();
  }, [activeConversion]);

  const restoreStableCurrency = useCallback(
    async (fallbackCurrency = activeConversion?.sourceCurrency) => {
      try {
        const activeClinic = await queryClient.fetchQuery({
          ...api.clinics.queryOptions.active(),
          staleTime: 0
        });

        clearActiveConversion(activeClinic?.currency ?? fallbackCurrency);
      } catch {
        clearActiveConversion(fallbackCurrency);
      }
    },
    [activeConversion?.sourceCurrency, clearActiveConversion, queryClient]
  );

  const handleCompletedConversion = useCallback(
    async (batch: CurrencyConversionBatchResponse) => {
      handledTerminalConversionRef.current = batch.id;
      updateActiveConversionStatus('completed');

      try {
        await refreshClinicCurrencyQueries(queryClient);

        const refreshedClinic = await queryClient.fetchQuery({
          ...api.clinics.queryOptions.active(),
          staleTime: 0
        });
        const targetCurrency = isSupportedClinicCurrency(batch.toCurrency)
          ? batch.toCurrency
          : undefined;

        clearActiveConversion(refreshedClinic?.currency ?? targetCurrency);
        toast.success(
          t('settings.clinic.currencyConversion.states.completed.title'),
          {
            description: t(
              'settings.clinic.currencyConversion.states.completed.description'
            )
          }
        );
      } catch {
        clearActiveConversion(
          isSupportedClinicCurrency(batch.toCurrency)
            ? batch.toCurrency
            : undefined
        );
        toast.success(
          t('settings.clinic.currencyConversion.states.completed.title'),
          {
            description: t(
              'settings.clinic.currencyConversion.states.completed.description'
            )
          }
        );
      } finally {
        delete trackedStartTimesRef.current[batch.id];
      }
    },
    [clearActiveConversion, queryClient, t, updateActiveConversionStatus]
  );

  const handleFailedConversion = useCallback(
    async (conversionId: string) => {
      handledTerminalConversionRef.current = conversionId;
      delete trackedStartTimesRef.current[conversionId];
      await restoreStableCurrency();
      await refreshClinicCurrencyQueries(queryClient);
      toast.error(t('settings.clinic.currencyConversion.states.failed.title'), {
        description: t(
          'settings.clinic.currencyConversion.states.failed.description'
        )
      });
    },
    [queryClient, restoreStableCurrency, t]
  );

  const detailQuery = api.clinics.hooks.useGetCurrencyConversion(
    activeConversion?.conversionId ?? '',
    {
      enabled: !!activeConversion?.conversionId,
      staleTime: 0,
      refetchInterval:
        activeConversion &&
        activeConversion.status !== 'completed' &&
        activeConversion.status !== 'failed'
          ? CURRENCY_CONVERSION_STATUS_POLL_INTERVAL_MS
          : false
    }
  );

  useEffect(() => {
    if (!activeConversion || !detailQuery.data) {
      return;
    }

    if (
      isCurrencyConversionStatus(detailQuery.data.status) &&
      detailQuery.data.status !== activeConversion.status
    ) {
      updateActiveConversionStatus(detailQuery.data.status);
    }

    if (handledTerminalConversionRef.current === detailQuery.data.id) {
      return;
    }

    if (detailQuery.data.status === 'completed') {
      void handleCompletedConversion(detailQuery.data);

      return;
    }

    if (detailQuery.data.status === 'failed') {
      void handleFailedConversion(detailQuery.data.id);
    }
  }, [
    activeConversion,
    detailQuery.data,
    handleCompletedConversion,
    handleFailedConversion,
    updateActiveConversionStatus
  ]);

  useEffect(() => {
    if (
      !activeConversion ||
      activeConversion.status === 'completed' ||
      activeConversion.status === 'failed'
    ) {
      return;
    }

    const startedAt =
      trackedStartTimesRef.current[activeConversion.conversionId] ?? Date.now();
    const elapsed = Date.now() - startedAt;
    const remaining = Math.max(
      CURRENCY_CONVERSION_STATUS_MAX_WAIT_MS - elapsed,
      0
    );

    const timeoutId = window.setTimeout(() => {
      if (
        handledTerminalConversionRef.current === activeConversion.conversionId
      ) {
        return;
      }

      void handleFailedConversion(activeConversion.conversionId);
    }, remaining);

    return () => window.clearTimeout(timeoutId);
  }, [activeConversion, handleFailedConversion]);
}
