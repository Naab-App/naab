import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { addDays, format } from 'date-fns';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';
import type { GetAppointmentsQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetAppointmentsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getAppointments(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  byDate: (
    date: Date,
    options?: { excludeFinished?: boolean; dentistId?: string }
  ) => {
    const startDate = format(date, 'yyyy-MM-dd');
    const endDate = startDate;
    const params: GetAppointmentsQueryParams = {
      startDate,
      endDate,
      ...(options?.excludeFinished && { excludeFinished: true }),
      ...(options?.dentistId && { dentistId: options.dentistId })
    };
    return tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getAppointments(params),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    });
  },
  byDateRange: (date: Date) => {
    const startDate = format(addDays(date, -2), 'yyyy-MM-dd');
    const endDate = format(addDays(date, 2), 'yyyy-MM-dd');
    const params: GetAppointmentsQueryParams = { startDate, endDate };
    return tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getAppointments(params),
      staleTime: STALE_TIME.SHORT,
      gcTime: GC_TIME.DEFAULT
    });
  },
  detail: (appointmentId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(appointmentId),
      queryFn: () => functions.getAppointment(appointmentId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const appointmentsListQueryOptions = queryOptions.list;
export const appointmentsByDateQueryOptions = queryOptions.byDate;
export const appointmentsByDateRangeQueryOptions = queryOptions.byDateRange;
export const appointmentDetailQueryOptions = queryOptions.detail;
