import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Visit } from './visit';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useTodayVisitsSection } from '@/hooks/pages/_app/dashboard';

export function TodayVisitsSection() {
  const { t } = useTranslation();
  const todayVisits = useTodayVisitsSection();

  return (
    <Card className="gap-y-1.5 md:gap-y-3 max-h-64 md:max-h-97 flex-1 w-full">
      <CardHeader className="p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.todayVisits.title', "Today's Visits")}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.todayVisits.subtitle', 'Upcoming visits for today')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-1 md:gap-y-2 h-full overflow-y-auto hide-scrollbar p-0 md:p-0">
        {todayVisits.isLoading ? (
          <div className="flex items-center justify-center h-full min-h-32">
            <LoadingSpinner size="sm" />
          </div>
        ) : todayVisits.isEmpty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarBlankIcon
                  weight="duotone"
                  className="size-4 md:size-5"
                />
              </EmptyMedia>
              <EmptyTitle>
                {t('dashboard.todayVisits.empty.title', 'No visits scheduled')}
              </EmptyTitle>
              <EmptyDescription>
                {t(
                  'dashboard.todayVisits.empty.description',
                  'There are no upcoming visits today.'
                )}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          todayVisits.visits.map((visit) => (
            <Visit
              key={visit.id}
              visit={visit}
              onClick={todayVisits.handleVisitClick}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
