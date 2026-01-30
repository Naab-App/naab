import { dashboardKeys } from '@/api/dashboard/keys';
import { patientsKeys } from '@/api/patients/keys';
import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import type { QueryClient } from '@tanstack/react-query';

import { type OptimisticContext, createCacheUtils } from '../common';
import { appointmentsKeys } from './keys';
import type {
  AppointmentListResponse,
  AppointmentResponse,
  CreateAppointmentRequest,
  UpdateAppointmentRequest
} from './types';

export type AppointmentOptimisticContext = OptimisticContext<
  AppointmentResponse,
  AppointmentListResponse
> & {
  previousPatientAppointmentLists?: Map<string, AppointmentListResponse>;
};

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

export function savePatientAppointmentLists(
  queryClient: QueryClient
): Map<string, AppointmentListResponse> {
  const queries = queryClient.getQueriesData<AppointmentListResponse>({
    queryKey: patientsKeys.appointmentLists()
  });
  return new Map(
    queries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as AppointmentListResponse])
  );
}

export function restorePatientAppointmentLists(
  queryClient: QueryClient,
  previousLists: Map<string, AppointmentListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export function onErrorAppointment(
  queryClient: QueryClient,
  appointmentId: string | undefined,
  context: AppointmentOptimisticContext | undefined
): void {
  cacheUtils.onError(queryClient, appointmentId, context);
  if (context?.previousPatientAppointmentLists) {
    restorePatientAppointmentLists(queryClient, context.previousPatientAppointmentLists);
  }
}

export function onSettledAppointment(
  queryClient: QueryClient,
  appointmentId?: string
): void {
  cacheUtils.onSettled(queryClient, appointmentId);
  queryClient.invalidateQueries({ queryKey: dashboardKeys.popularTreatments() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: [...dashboardKeys.all, 'visitor-stats'] });
  queryClient.invalidateQueries({ queryKey: patientsKeys.appointments() });
  // Invalidate treatment plans since appointments are linked to procedures
  queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.details() });
}

export const optimisticUpdateAppointment = cacheUtils.onMutateUpdate;
export const rollbackAppointment = cacheUtils.onError;
