import { useCallback, useEffect, useRef } from 'react';
import type { CurrencyConversionBatchResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import {
  CURRENCY_CONVERSION_STATUS_MAX_WAIT_MS,
  refreshClinicCurrencyQueries
} from '@/lib/currency-conversion';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  isCurrencyConversionStatus,
  isSupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';
import { useCurrencyStore } from '@/stores/currency';

export function useCurrencyConversionMonitor() {
  const { t } = useTranslation();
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
        if (!convexClient) {
          clearActiveConversion(fallbackCurrency);

          return;
        }
        const activeClinicDoc = await convexClient.query(
          convexApi.clinics.get,
          {}
        );
        const nextCurrency =
          activeClinicDoc?.currency &&
          isSupportedClinicCurrency(activeClinicDoc.currency)
            ? activeClinicDoc.currency
            : fallbackCurrency;

        clearActiveConversion(nextCurrency);
      } catch {
        clearActiveConversion(fallbackCurrency);
      }
    },
    [activeConversion?.sourceCurrency, clearActiveConversion]
  );

  const handleCompletedConversion = useCallback(
    async (batch: CurrencyConversionBatchResponse) => {
      handledTerminalConversionRef.current = batch.id;
      updateActiveConversionStatus('completed');

      try {
        await refreshClinicCurrencyQueries();

        const refreshedClinicDoc = convexClient
          ? await convexClient.query(convexApi.clinics.get, {})
          : null;
        const refreshedCurrency =
          refreshedClinicDoc?.currency &&
          isSupportedClinicCurrency(refreshedClinicDoc.currency)
            ? refreshedClinicDoc.currency
            : undefined;
        const targetCurrency = isSupportedClinicCurrency(batch.toCurrency)
          ? batch.toCurrency
          : undefined;

        clearActiveConversion(refreshedCurrency ?? targetCurrency);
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
    [clearActiveConversion, t, updateActiveConversionStatus]
  );

  const handleFailedConversion = useCallback(
    async (conversionId: string) => {
      handledTerminalConversionRef.current = conversionId;
      delete trackedStartTimesRef.current[conversionId];
      await restoreStableCurrency();
      await refreshClinicCurrencyQueries();
      toast.error(t('settings.clinic.currencyConversion.states.failed.title'), {
        description: t(
          'settings.clinic.currencyConversion.states.failed.description'
        )
      });
    },
    [restoreStableCurrency, t]
  );

  const detailData = useQuery(
    convexApi.currencyConversions.get,
    activeConversion?.conversionId
      ? { conversionId: activeConversion.conversionId }
      : 'skip'
  );

  const detailQuery = {
    data: detailData
  };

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
