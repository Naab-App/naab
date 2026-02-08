import { ensureData } from '@/api/common';
import { apiClient } from '@/api/openapi-instance';

import type {
  CreatePatientAppointmentRequest,
  CreatePatientAppointmentResponse,
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams,
  PatientAppointmentsResponse,
  RestorePatientResponse,
  ToothHistoryResponse,
  UpdatePatientAppointmentRequest,
  UpdatePatientAppointmentResponse,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';

export async function getPatientsFn(params?: GetPatientsQueryParams) {
  const response = await apiClient.GET('/api/v1/patients', {
    params: { query: params as Record<string, unknown> }
  });
  return ensureData(response.data, '/api/v1/patients');
}

export async function getPatientsSummaryFn(
  params?: GetPatientsSummaryQueryParams
) {
  const response = await apiClient.GET('/api/v1/patients/summary', {
    params: { query: params }
  });
  return ensureData(response.data, '/api/v1/patients/summary');
}

export async function getPatientFn(patientId: string) {
  const response = await apiClient.GET('/api/v1/patients/{patientId}', {
    params: { path: { patientId } }
  });
  return ensureData(response.data, `/api/v1/patients/${patientId}`);
}

export async function getPatientDentistsFn(patientId: string) {
  const response = await apiClient.GET(
    '/api/v1/patients/{patientId}/dentists',
    {
      params: { path: { patientId } }
    }
  );
  return ensureData(response.data, `/api/v1/patients/${patientId}/dentists`);
}

export async function createPatientFn(body: CreatePatientRequest) {
  const response = await apiClient.POST('/api/v1/patients', { body });
  return ensureData(response.data, '/api/v1/patients') as CreatePatientResponse;
}

export async function updatePatientFn(
  patientId: string,
  body: UpdatePatientRequest
) {
  const response = await apiClient.PATCH('/api/v1/patients/{patientId}', {
    params: { path: { patientId } },
    body
  });
  return ensureData(
    response.data,
    `/api/v1/patients/${patientId}`
  ) as UpdatePatientResponse;
}

export async function deletePatientFn(patientId: string) {
  return apiClient.DELETE('/api/v1/patients/{patientId}', {
    params: { path: { patientId } }
  });
}

export async function restorePatientFn(patientId: string) {
  const response = await apiClient.POST(
    '/api/v1/patients/{patientId}/restore',
    {
      params: { path: { patientId } }
    }
  );
  return ensureData(
    response.data,
    `/api/v1/patients/${patientId}/restore`
  ) as RestorePatientResponse;
}

export async function getPatientAppointmentsFn(
  patientId: string,
  params?: GetPatientAppointmentsQueryParams
) {
  const response = await apiClient.GET('/api/v1/appointments', {
    params: { query: { ...params, patientId } }
  });
  return ensureData(
    response.data,
    '/api/v1/appointments'
  ) as PatientAppointmentsResponse;
}

export async function createPatientAppointmentFn(
  body: CreatePatientAppointmentRequest
) {
  const response = await apiClient.POST('/api/v1/appointments', { body });
  return ensureData(
    response.data,
    '/api/v1/appointments'
  ) as CreatePatientAppointmentResponse;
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
  return ensureData(
    response.data,
    `/api/v1/appointments/${appointmentId}`
  ) as UpdatePatientAppointmentResponse;
}

export async function deletePatientAppointmentFn(appointmentId: string) {
  return apiClient.DELETE('/api/v1/appointments/{appointmentId}', {
    params: { path: { appointmentId } }
  });
}

export async function getToothHistoryFn(
  patientId: string,
  params?: GetToothHistoryQueryParams
): Promise<ToothHistoryResponse> {
  const response = await apiClient.GET(
    '/api/v1/patients/{patientId}/tooth-history',
    {
      params: { path: { patientId }, query: params }
    }
  );
  return ensureData(
    response.data,
    `/api/v1/patients/${patientId}/tooth-history`
  ) as ToothHistoryResponse;
}

export const functions = {
  getPatients: getPatientsFn,
  getPatientsSummary: getPatientsSummaryFn,
  getPatient: getPatientFn,
  getPatientDentists: getPatientDentistsFn,
  createPatient: createPatientFn,
  updatePatient: updatePatientFn,
  deletePatient: deletePatientFn,
  restorePatient: restorePatientFn,
  getPatientAppointments: getPatientAppointmentsFn,
  createPatientAppointment: createPatientAppointmentFn,
  updatePatientAppointment: updatePatientAppointmentFn,
  deletePatientAppointment: deletePatientAppointmentFn,
  getToothHistory: getToothHistoryFn
};
