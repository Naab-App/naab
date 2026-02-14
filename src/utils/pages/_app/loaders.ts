import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { startOfDay } from 'date-fns';
import { preloadNotificationsPopover } from '@/components/core/notifications-popover/query-options';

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
  void preloadNotificationsPopover();
  const [activeClinic] = await Promise.all([
    queryClient.ensureQueryData(api.clinics.queryOptions.active()),
    queryClient.ensureQueryData(api.branches.queryOptions.list()),
    queryClient.ensureQueryData(
      api.notifications.queryOptions.list({
        limit: 20
      })
    )
  ]);

  void queryClient.prefetchQuery(api.clinics.queryOptions.activeMemberRole());

  if (activeClinic?.id) {
    void queryClient.prefetchQuery(
      api.subscriptions.queryOptions.list(activeClinic.id)
    );
  }

  void queryClient.prefetchQuery(api.subscriptions.queryOptions.usage());
}
