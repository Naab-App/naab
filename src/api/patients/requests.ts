import { apiClient } from '@/api/openapi-instance';

import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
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

export async function getPatientsSummaryFn(params?: GetPatientsSummaryQueryParams) {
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

export async function createPatientFn(body: CreatePatientRequest) {
  const response = await apiClient.POST('/api/v1/patients', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create patient');
  }

  return response.data as CreatePatientResponse;
}

export async function updatePatientFn(patientId: string, body: UpdatePatientRequest) {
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


