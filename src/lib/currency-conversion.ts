import type { GetActiveCurrencyConversionResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { mapBatchToActiveClinicCurrencyConversion } from '@/constants/pages/_app/settings/currency-conversion';
import type { ClinicCurrency } from '@/stores/currency';
import { useCurrencyStore } from '@/stores/currency';

export {
  CURRENCY_CONVERSION_STATUS_MAX_WAIT_MS,
  CURRENCY_CONVERSION_STATUS_POLL_INTERVAL_MS
} from '@/constants/pages/_app/settings/currency-conversion';

export function applyCurrencyServerState(params: {
  clinicCurrency?: ClinicCurrency;
  activeConversion?: GetActiveCurrencyConversionResponse;
}): void {
  const store = useCurrencyStore.getState();
  const activeConversion = mapBatchToActiveClinicCurrencyConversion(
    params.activeConversion
  );

  if (params.clinicCurrency) {
    store.setStableCurrency(params.clinicCurrency);
  }

  if (activeConversion) {
    store.setActiveConversion(activeConversion);

    return;
  }

  store.clearActiveConversion(params.clinicCurrency);
}

export async function fetchActiveCurrencyConversion(
  _cache?: unknown
): Promise<GetActiveCurrencyConversionResponse> {
  if (!convexClient) {
    return null;
  }

  return await convexClient.query(convexApi.currencyConversions.getActive, {});
}

export async function recoverActiveCurrencyConversion(
  cache?: unknown,
  clinicCurrency?: ClinicCurrency
) {
  const activeConversion = await fetchActiveCurrencyConversion(cache);

  applyCurrencyServerState({
    clinicCurrency,
    activeConversion
  });

  return mapBatchToActiveClinicCurrencyConversion(activeConversion);
}

export async function refreshClinicCurrencyQueries(
  _cache?: unknown
): Promise<void> {
  // Convex subscriptions refresh affected reads automatically after mutations.
}
