import { apiClient } from '@/api/openapi-instance';

import type {
  CreateAppointmentRequest,
  CreateAppointmentResponse,
  GetAppointmentsQueryParams,
  UpdateAppointmentRequest,
  UpdateAppointmentResponse
} from './types';

export async function getAppointmentsFn(params?: GetAppointmentsQueryParams) {
  const response = await apiClient.GET('/api/v1/appointments', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get appointments');
  }

  return response.data;
}

export async function getAppointmentFn(appointmentId: string) {
  const response = await apiClient.GET('/api/v1/appointments/{appointmentId}', {
    params: { path: { appointmentId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get appointment');
  }

  return response.data;
}

export async function createAppointmentFn(body: CreateAppointmentRequest) {
  const response = await apiClient.POST('/api/v1/appointments', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create appointment');
  }

  return response.data as CreateAppointmentResponse;
}

export async function updateAppointmentFn(
  appointmentId: string,
  body: UpdateAppointmentRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/appointments/{appointmentId}',
    {
      params: { path: { appointmentId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from update appointment');
  }

  return response.data as UpdateAppointmentResponse;
}

export async function deleteAppointmentFn(appointmentId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/appointments/{appointmentId}',
    {
      params: { path: { appointmentId } }
    }
  );

  return response;
}
