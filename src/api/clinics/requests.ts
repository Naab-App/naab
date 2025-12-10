import { apiClient } from '@/api/openapi-instance';

import {
  type CreateClinicRequest,
  type CreateClinicResponse,
  type GetActiveClinicResponse,
  type GetClinicsQueryParams,
  type SwitchClinicRequest,
  type SwitchClinicResponse,
  type UpdateClinicRequest,
  type UpdateClinicResponse
} from './types';

export async function getClinicsFn(params?: GetClinicsQueryParams) {
  const response = await apiClient.GET('/api/v1/clinics', {
    params: {
      query: params
    }
  });

  if (!response.data) {
    throw new Error('No data returned from get clinics');
  }

  return response.data;
}

export async function getClinicFn(id: string) {
  const response = await apiClient.GET('/api/v1/clinics/{id}', {
    params: {
      path: { id }
    }
  });

  if (!response.data) {
    throw new Error('No data returned from get clinic');
  }

  return response.data;
}

export async function createClinicFn(body: CreateClinicRequest) {
  const response = await apiClient.POST('/api/v1/clinics', {
    body
  });

  if (!response.data) {
    throw new Error('No data returned from create clinic');
  }

  return response.data as CreateClinicResponse;
}

export async function updateClinicFn(id: string, body: UpdateClinicRequest) {
  const response = await apiClient.PUT('/api/v1/clinics/{id}', {
    params: {
      path: { id }
    },
    body
  });

  if (!response.data) {
    throw new Error('No data returned from update clinic');
  }

  return response.data as UpdateClinicResponse;
}

export async function deleteClinicFn(id: string) {
  const response = await apiClient.DELETE('/api/v1/clinics/{id}', {
    params: {
      path: { id }
    }
  });

  return response;
}

export async function switchClinicFn(body: SwitchClinicRequest) {
  const response = await apiClient.POST('/api/v1/clinics/switch', {
    body
  });

  if (!response.data) {
    throw new Error('No data returned from switch clinic');
  }

  return response.data as SwitchClinicResponse;
}

export async function getActiveClinicFn() {
  const response = await apiClient.GET('/api/v1/clinics/active');

  if (!response.data) {
    throw new Error('No data returned from get active clinic');
  }

  return response.data as GetActiveClinicResponse;
}
