import { api } from '@/api';
import { startOfDay } from 'date-fns';
import { preloadNotificationsPopover } from '@/components/core/notifications-popover/query-options';
import type { ClinicCurrency } from '@/stores/currency';
import { useCurrencyStore } from '@/stores/currency';
import { ensureQueryDataWithRevalidation } from '@/utils/core/route-guards';

const DEFAULT_VISITS_PAST_DAYS = 7;
const DEFAULT_VISITS_FUTURE_DAYS = 30;

interface VisitsDateRangeParams {
  baseDate?: Date;
  pastDays?: number;
  futureDays?: number;
}

export interface VisitsDateRangeIso {
  start: string;
  end: string;
}

export function getVisitsDateRangeIso(
  params: VisitsDateRangeParams = {}
): VisitsDateRangeIso {
  const today = startOfDay(params.baseDate ?? new Date());
  const pastDays = params.pastDays ?? DEFAULT_VISITS_PAST_DAYS;
  const futureDays = params.futureDays ?? DEFAULT_VISITS_FUTURE_DAYS;

  const start = new Date(today);
  start.setDate(start.getDate() - pastDays);

  const end = new Date(today);
  end.setDate(end.getDate() + futureDays);

  return {
    start: start.toISOString(),
    end: end.toISOString()
  };
}

export async function loader(): Promise<void> {
  const activeClinicPromise = ensureQueryDataWithRevalidation(
    api.clinics.queryOptions.active()
  );

  const nonBlockingPrefetches: Array<Promise<unknown>> = [
    activeClinicPromise
      .then((activeClinic) => {
        const clinicCurrency = (
          activeClinic as { currency?: string } | undefined
        )?.currency as ClinicCurrency | undefined;
        if (clinicCurrency) {
          useCurrencyStore.getState().setCurrency(clinicCurrency);
        }

        if (!activeClinic?.id) {
          return undefined;
        }

        return ensureQueryDataWithRevalidation(
          api.subscriptions.queryOptions.list(activeClinic.id)
        );
      })
      .catch(() => undefined),
    ensureQueryDataWithRevalidation(
      api.notifications.queryOptions.list({
        limit: 20
      })
    ),
    preloadNotificationsPopover(),
    ensureQueryDataWithRevalidation(
      api.clinics.queryOptions.activeMemberRole()
    ),
    ensureQueryDataWithRevalidation(api.subscriptions.queryOptions.usage())
  ];

  void Promise.allSettled(nonBlockingPrefetches);
}
