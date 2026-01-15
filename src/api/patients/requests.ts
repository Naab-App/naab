import { apiClient } from '@/api/openapi-instance';

import type {
  CreatePatientAppointmentRequest,
  CreatePatientAppointmentResponse,
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  UpdatePatientAppointmentRequest,
  UpdatePatientAppointmentResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';

export async function getPatientsFn(params?: GetPatientsQueryParams) {
  const response = await apiClient.GET('/api/v1/patients', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patients');
  }

  return response.data;
}

export async function getPatientsSummaryFn(
  params?: GetPatientsSummaryQueryParams
) {
  const response = await apiClient.GET('/api/v1/patients/summary', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patients summary');
  }

  return response.data;
}

export async function getPatientFn(patientId: string) {
  const response = await apiClient.GET('/api/v1/patients/{patientId}', {
    params: { path: { patientId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patient');
  }

  return response.data;
}

export async function getPatientDoctorsFn(patientId: string) {
  const response = await apiClient.GET('/api/v1/patients/{patientId}/doctors', {
    params: { path: { patientId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patient doctors');
  }

  return response.data;
}

export async function createPatientFn(body: CreatePatientRequest) {
  const response = await apiClient.POST('/api/v1/patients', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create patient');
  }

  return response.data as CreatePatientResponse;
}

export async function updatePatientFn(
  patientId: string,
  body: UpdatePatientRequest
) {
  const response = await apiClient.PATCH('/api/v1/patients/{patientId}', {
    params: { path: { patientId } },
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update patient');
  }

  return response.data as UpdatePatientResponse;
}

export async function deletePatientFn(patientId: string) {
  const response = await apiClient.DELETE('/api/v1/patients/{patientId}', {
    params: { path: { patientId } }
  });

  return response;
}

export async function getPatientAppointmentsFn(
  patientId: string,
  params?: GetPatientAppointmentsQueryParams
) {
  const response = await apiClient.GET('/api/v1/appointments', {
    params: { query: { ...params, patientId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patient appointments');
  }

  return response.data;
}

export async function createPatientAppointmentFn(
  body: CreatePatientAppointmentRequest
) {
  const response = await apiClient.POST('/api/v1/appointments', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create patient appointment');
  }

  return response.data as CreatePatientAppointmentResponse;
}

export async function updatePatientAppointmentFn(
  appointmentId: string,
  body: UpdatePatientAppointmentRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/appointments/{appointmentId}',
    {
      params: { path: { appointmentId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from update patient appointment');
  }

  return response.data as UpdatePatientAppointmentResponse;
}

export async function deletePatientAppointmentFn(appointmentId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/appointments/{appointmentId}',
    {
      params: { path: { appointmentId } }
    }
  );

  return response;
}
