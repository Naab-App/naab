import { dashboardKeys } from '@/api/dashboard/keys';
import { patientsKeys } from '@/api/patients/keys';
import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import type { TreatmentPlanResponse } from '@/api/treatment-plans/types';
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
  previousTreatmentPlanDetails?: Map<string, TreatmentPlanResponse>;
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
      .map(([key, data]) => [
        JSON.stringify(key),
        data as AppointmentListResponse
      ])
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

export function saveTreatmentPlanDetails(
  queryClient: QueryClient
): Map<string, TreatmentPlanResponse> {
  const queries = queryClient.getQueriesData<TreatmentPlanResponse>({
    queryKey: treatmentPlansKeys.details()
  });
  return new Map(
    queries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as TreatmentPlanResponse
      ])
  );
}

export function restoreTreatmentPlanDetails(
  queryClient: QueryClient,
  previousDetails: Map<string, TreatmentPlanResponse>
): void {
  for (const [keyStr, data] of previousDetails) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export function updateTreatmentPlanAppointmentCache(
  queryClient: QueryClient,
  appointmentId: string,
  treatmentPlanId: string,
  updates: { startTime?: string; endTime?: string; status?: string }
): void {
  queryClient.setQueryData<TreatmentPlanResponse>(
    treatmentPlansKeys.detail(treatmentPlanId),
    (old) => {
      if (!old?.procedures) return old;
      return {
        ...old,
        procedures: old.procedures.map((proc) => {
          if (proc.appointment?.id !== appointmentId) return proc;
          return {
            ...proc,
            appointment: {
              ...proc.appointment,
              ...(updates.startTime && { startTime: updates.startTime }),
              ...(updates.endTime && { endTime: updates.endTime }),
              ...(updates.status && {
                status: updates.status as NonNullable<
                  typeof proc.appointment
                >['status']
              })
            }
          };
        })
      };
    }
  );
}

export function onErrorAppointment(
  queryClient: QueryClient,
  appointmentId: string | undefined,
  context: AppointmentOptimisticContext | undefined
): void {
  cacheUtils.onError(
    queryClient,
    appointmentId,
    context as
      | OptimisticContext<AppointmentResponse, AppointmentListResponse>
      | undefined
  );
  if (context?.previousPatientAppointmentLists) {
    restorePatientAppointmentLists(
      queryClient,
      context.previousPatientAppointmentLists
    );
  }
  if (context?.previousTreatmentPlanDetails) {
    restoreTreatmentPlanDetails(
      queryClient,
      context.previousTreatmentPlanDetails
    );
  }
}

export function onSettledAppointment(
  queryClient: QueryClient,
  appointmentId?: string
): void {
  cacheUtils.onSettled(queryClient, appointmentId);
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  queryClient.invalidateQueries({ queryKey: patientsKeys.appointments() });
  queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.details() });
}

export const optimisticUpdateAppointment = cacheUtils.onMutateUpdate;
export const rollbackAppointment = cacheUtils.onError;
