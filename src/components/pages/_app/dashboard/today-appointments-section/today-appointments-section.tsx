import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Appointment } from './appointment';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useTodayAppointmentsSection } from '@/hooks/pages/_app/dashboard';

export function TodayAppointmentsSection() {
  const { t } = useTranslation();
  const todayAppointments = useTodayAppointmentsSection();

  return (
    <Card className="gap-y-1.5 md:gap-y-3 max-h-64 md:max-h-97 flex-1 w-full min-h-[262px]">
      <CardHeader className="p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.todayAppointments.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.todayAppointments.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-1 md:gap-y-2 h-full overflow-y-auto hide-scrollbar p-0 md:p-0">
        {todayAppointments.isLoading ? (
          <div className="flex items-center justify-center h-full min-h-32">
            <LoadingSpinner size="sm" />
          </div>
        ) : todayAppointments.isEmpty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarBlankIcon
                  weight="duotone"
                  className="size-4 md:size-5"
                />
              </EmptyMedia>
              <EmptyTitle>
                {t('dashboard.todayAppointments.empty.title' as never)}
              </EmptyTitle>
              <EmptyDescription>
                {t('dashboard.todayAppointments.empty.description' as never)}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          todayAppointments.appointments.map((appointment) => (
            <Appointment
              key={appointment.id}
              appointment={appointment}
              onClick={todayAppointments.handleAppointmentClick}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
