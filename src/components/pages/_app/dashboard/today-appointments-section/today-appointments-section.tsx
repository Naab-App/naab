import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Appointment } from './appointment';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { useTodayAppointmentsSection } from '@/hooks/pages/_app/dashboard';

export function TodayAppointmentsSection() {
  const { t } = useTranslation();
  const todayAppointments = useTodayAppointmentsSection();

  return (
    <Card className="p-4 md:p-5 gap-y-3 md:gap-y-4 flex-1 md:flex-auto">
      <CardHeader>
        <CardTitle className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.todayAppointments.title')}
          </p>
          <p className="text-text-tertiary text-xs md:text-sm font-normal">
            {t('dashboard.todayAppointments.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-2 max-h-48 md:max-h-64 overflow-y-auto hide-scrollbar">
        {todayAppointments.isLoading ? (
          <>
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </>
        ) : todayAppointments.isEmpty ? (
          <Empty className="py-8 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarBlankIcon weight="duotone" className="size-5" />
              </EmptyMedia>
              <EmptyTitle className="text-base">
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
              props={{
                appointment,
                onClick: todayAppointments.handleAppointmentClick
              }}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
