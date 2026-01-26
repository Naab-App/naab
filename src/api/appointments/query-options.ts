import { queryOptions } from '@tanstack/react-query';
import { format } from 'date-fns';

import { GC_TIME, STALE_TIME } from '../common';
import { appointmentsKeys } from './keys';
import { getAppointmentFn, getAppointmentsFn } from './requests';
import type { GetAppointmentsQueryParams } from './types';

export function appointmentsListQueryOptions(
  params?: GetAppointmentsQueryParams
) {
  return queryOptions({
    queryKey: appointmentsKeys.list(params),
    queryFn: () => getAppointmentsFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function appointmentsByDateQueryOptions(
  date: Date,
  options?: { excludeFinished?: boolean; dentistId?: string }
) {
  const startDate = format(date, 'yyyy-MM-dd');
  const endDate = startDate;
  const params: GetAppointmentsQueryParams = {
    startDate,
    endDate,
    ...(options?.excludeFinished && { excludeFinished: true }),
    ...(options?.dentistId && { dentistId: options.dentistId })
  };
  return queryOptions({
    queryKey: appointmentsKeys.list(params),
    queryFn: () => getAppointmentsFn(params),
    staleTime: STALE_TIME.SHORT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function appointmentDetailQueryOptions(appointmentId: string) {
  return queryOptions({
    queryKey: appointmentsKeys.detail(appointmentId),
    queryFn: () => getAppointmentFn(appointmentId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}
