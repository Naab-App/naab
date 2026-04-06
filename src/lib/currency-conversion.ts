import { api } from '@/api';
import type {
  CurrencyConversionBatchResponse,
  GetActiveCurrencyConversionResponse,
} from '@/api/clinics/types';
import { mapBatchToActiveClinicCurrencyConversion } from '@/constants/pages/_app/settings/currency-conversion';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { ClinicCurrency } from '@/stores/currency';
import { useCurrencyStore } from '@/stores/currency';

export const CURRENCY_CONVERSION_STATUS_POLL_INTERVAL_MS = 3000;
export const CURRENCY_CONVERSION_STATUS_MAX_WAIT_MS = 10 * 60 * 1000;

const CLINIC_QUERY_KEYS_TO_REFRESH: QueryKey[] = [
  api.clinics.keys.active,
  api.clinics.keys.activeCurrencyConversion,
  api.branches.keys.all,
  api.dashboard.keys.all,
  api.dentists.keys.all,
  api.expenses.keys.all,
  api.families.keys.all,
  api.invoices.keys.all,
  api.patients.keys.all,
  api.stock.keys.all,
  api.treatments.keys.all,
  api.treatmentPlans.keys.all,
  api.treasury.keys.all,
  api.visits.keys.all,
];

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
  queryClient: QueryClient
): Promise<GetActiveCurrencyConversionResponse> {
  return queryClient.fetchQuery({
    ...api.clinics.queryOptions.activeCurrencyConversion(),
    staleTime: 0,
  });
}

export async function recoverActiveCurrencyConversion(
  queryClient: QueryClient,
  clinicCurrency?: ClinicCurrency
) {
  const activeConversion = await fetchActiveCurrencyConversion(queryClient);

  applyCurrencyServerState({
    clinicCurrency,
    activeConversion,
  });

  return mapBatchToActiveClinicCurrencyConversion(activeConversion);
}

export async function refreshClinicCurrencyQueries(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all(
    CLINIC_QUERY_KEYS_TO_REFRESH.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  );

  await Promise.all(
    CLINIC_QUERY_KEYS_TO_REFRESH.map((queryKey) =>
      queryClient.refetchQueries({
        queryKey,
        type: 'active',
      })
    )
  );
}

export function getCurrencyConversionCompletionTargetCurrency(
  batch: CurrencyConversionBatchResponse | null | undefined
): ClinicCurrency | undefined {
  const activeConversion = mapBatchToActiveClinicCurrencyConversion(batch);

  return activeConversion?.targetCurrency;
}
