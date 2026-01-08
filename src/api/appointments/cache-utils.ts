import type { QueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/api/dashboard/keys';

import { createCacheUtils, type OptimisticContext } from '../common';
import { appointmentsKeys } from './keys';
import type {
  AppointmentListResponse,
  AppointmentResponse,
  CreateAppointmentRequest,
  UpdateAppointmentRequest
} from './types';

export type AppointmentOptimisticContext = OptimisticContext<AppointmentResponse, AppointmentListResponse>;

const cacheUtils = createCacheUtils<
  AppointmentResponse,
  AppointmentListResponse,
  CreateAppointmentRequest,
  UpdateAppointmentRequest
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
  queryClient.invalidateQueries({ queryKey: dashboardKeys.popularTreatments() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: [...dashboardKeys.all, 'visitor-stats'] });
}

export async function optimisticUpdateAppointment(
  queryClient: QueryClient,
  appointmentId: string,
  updates: Partial<UpdateAppointmentRequest>
): Promise<AppointmentOptimisticContext> {
  return cacheUtils.onMutateUpdate(queryClient, appointmentId, updates);
}

export function rollbackAppointment(
  queryClient: QueryClient,
  appointmentId: string | undefined,
  context: AppointmentOptimisticContext | undefined
): void {
  cacheUtils.onError(queryClient, appointmentId, context);
}
