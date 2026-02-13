import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DeleteVisitDialog } from '@/components/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useTodayVisitsSection } from '@/hooks/pages/_app/dashboard';

import { Visit } from './visit';

export function TodayVisitsSection() {
  const { t } = useTranslation();
  const todayVisits = useTodayVisitsSection();

  return (
    <>
      <Card className="gap-y-3 max-h-97 flex-1 w-full">
        <CardHeader className="p-0 md:p-0">
          <CardTitle className="flex flex-col gap-y-0">
            <p className="text-text-primary text-base font-semibold">
              {t('dashboard.todayVisits.title', "Today's Visits")}
            </p>
            <p className="text-text-tertiary text-sm font-normal">
              {t('dashboard.todayVisits.subtitle', 'Upcoming visits for today')}
            </p>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-y-2 h-full overflow-y-auto hide-scrollbar p-0">
          {todayVisits.isEmpty ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarBlankIcon weight="duotone" className="size-5" />
                </EmptyMedia>
                <EmptyTitle>
                  {t(
                    'dashboard.todayVisits.empty.title',
                    'No visits scheduled'
                  )}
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
                onShowDetails={todayVisits.handleVisitClick}
                onViewPatient={
                  todayVisits.canViewPatient
                    ? todayVisits.handleViewPatient
                    : undefined
                }
                onMarkLate={
                  todayVisits.canUpdateVisit
                    ? todayVisits.handleStatusToggle
                    : undefined
                }
                onPayInvoice={
                  todayVisits.canPayInvoice
                    ? todayVisits.handlePayInvoice
                    : undefined
                }
                onDelete={
                  todayVisits.canDeleteVisit
                    ? todayVisits.handleDeleteVisit
                    : undefined
                }
              />
            ))
          )}
        </CardContent>
      </Card>
      <DeleteVisitDialog dialog={todayVisits.deleteVisitDialog} />
    </>
  );
}
