import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { applyCurrencyServerState } from '@/lib/currency-conversion';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { startOfDay } from 'date-fns';
import { preloadNotificationsPopover } from '@/components/core/notifications-popover/query-options';
import { runLoaderPrefetchPlan } from '@/utils/core/loader-prefetch';
import {
  ensureQueryDataCached,
  ensureQueryDataWithRevalidation
} from '@/utils/core/route-guards';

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
  const activeCurrencyConversionPromise = queryClient.fetchQuery({
    ...api.clinics.queryOptions.activeCurrencyConversion(),
    staleTime: 0
  });

  const subscriptionInfoPromise = activeClinicPromise.then((activeClinic) => {
    if (!activeClinic?.id) {
      return undefined;
    }

    return queryClient.fetchQuery({
      ...api.subscriptions.queryOptions.info(activeClinic.id),
      queryFn: api.subscriptions.functions.getSubscriptionInfo,
      staleTime: 0,
      retry: false
    });
  });

  const applyCurrencyServerStatePromise = Promise.all([
    activeClinicPromise,
    activeCurrencyConversionPromise
  ])
    .then(([activeClinic, activeCurrencyConversion]) => {
      applyCurrencyServerState({
        clinicCurrency: activeClinic?.currency,
        activeConversion: activeCurrencyConversion
      });

      return undefined;
    })
    .catch(() => undefined);
  const notificationsPrefetchPromise = ensureQueryDataCached(
    api.notifications.queryOptions.list({
      limit: 20
    })
  );
  const activeMemberRolePrefetchPromise = ensureQueryDataCached(
    api.clinics.queryOptions.activeMemberRole()
  );
  const subscriptionUsagePrefetchPromise = ensureQueryDataCached(
    api.subscriptions.queryOptions.usage()
  );

  await runLoaderPrefetchPlan({
    critical: [subscriptionInfoPromise, activeCurrencyConversionPromise] as const,
    deferred: [
      applyCurrencyServerStatePromise,
      notificationsPrefetchPromise,
      activeMemberRolePrefetchPromise,
      subscriptionUsagePrefetchPromise
    ]
  });

  void scheduleAfterFirstPaint(() => {
    void preloadNotificationsPopover();
  });
}
