import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog';
import { Visit } from '@/components/pages/_app/dashboard/today-visits-section/visit';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useTodayVisitsSection } from '@/hooks/pages/_app/dashboard/today-visits-section';

export function TodayVisitsSection() {
  const { t } = useTranslation();
  const todayVisits = useTodayVisitsSection();

  return (
    <>
      <Card gap="dashboard" className="max-h-97 flex-1 w-full">
        <CardHeader className="flex flex-col gap-y-0">
          <CardTitle>{t('dashboard.todayVisits.title')}</CardTitle>
          <CardDescription>
            {t('dashboard.todayVisits.subtitle')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-y-2 h-full overflow-y-auto hide-scrollbar p-0">
          {todayVisits.isEmpty ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarBlankIcon weight="duotone" className="size-5" />
                </EmptyMedia>
                <EmptyTitle>
                  {t('dashboard.todayVisits.empty.title')}
                </EmptyTitle>
                <EmptyDescription>
                  {t('dashboard.todayVisits.empty.description')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            todayVisits.visits.map((visit) => (
              <Visit key={visit.id} visit={visit} todayVisits={todayVisits} />
            ))
          )}
        </CardContent>
      </Card>
      <DeleteVisitDialog dialog={todayVisits.deleteVisitDialog} />
    </>
  );
}
