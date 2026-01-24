import type { QueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/api/dashboard/keys';
import { patientsKeys } from '@/api/patients/keys';

import { createCacheUtils, type OptimisticContext } from '../common';
import { appointmentsKeys } from './keys';
import type {
  AppointmentListResponse,
  AppointmentResponse,
  CreateAppointmentRequest,
  UpdateAppointmentRequest
} from './types';

export type AppointmentOptimisticContext = OptimisticContext<AppointmentResponse, AppointmentListResponse>;

type AppointmentListItem = AppointmentListResponse['data'][number];

const cacheUtils = createCacheUtils<
  AppointmentResponse,
  AppointmentListResponse,
  CreateAppointmentRequest,
  UpdateAppointmentRequest,
  AppointmentListItem
>({
  keys: {
    all: appointmentsKeys.all,
    lists: appointmentsKeys.lists,
    detail: appointmentsKeys.detail
  }
});

export const onMutateCreateAppointment = cacheUtils.onMutateCreate;
export const onMutateUpdateAppointment = cacheUtils.onMutateUpdate;
export const onMutateDeleteAppointment = cacheUtils.onMutateDelete;
export const onErrorAppointment = cacheUtils.onError;

export function onSettledAppointment(queryClient: QueryClient, appointmentId?: string): void {
  cacheUtils.onSettled(queryClient, appointmentId);
  // Invalidate dashboard stats that depend on appointments
  queryClient.invalidateQueries({ queryKey: dashboardKeys.popularTreatments() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: [...dashboardKeys.all, 'visitor-stats'] });
  // Invalidate patient appointment lists
  queryClient.invalidateQueries({ queryKey: patientsKeys.appointments() });
}

// Convenience aliases for consistency with other cache-utils
export const optimisticUpdateAppointment = cacheUtils.onMutateUpdate;
export const rollbackAppointment = cacheUtils.onError;
