import { ensureData } from '@/api/common';
import { apiClient } from '@/api/openapi-instance';

import type {
  CreateDentistRequest,
  CreateDentistResponse,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  PromoteMemberRequest,
  PromoteMemberResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from './types';

export async function getDentistsFn(params?: GetDentistsQueryParams) {
  const response = await apiClient.GET('/api/v1/dentists', {
    params: { query: params }
  });
  return ensureData(response.data, '/api/v1/dentists');
}

export async function getDentistsSummaryFn(
  params?: GetDentistsSummaryQueryParams
) {
  const response = await apiClient.GET('/api/v1/dentists/summary', {
    params: { query: params }
  });
  return ensureData(response.data, '/api/v1/dentists/summary');
}

export async function getDentistFn(dentistId: string) {
  const response = await apiClient.GET('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } }
  });
  return ensureData(response.data, `/api/v1/dentists/${dentistId}`);
}

export async function createDentistFn(body: CreateDentistRequest) {
  const response = await apiClient.POST('/api/v1/dentists', { body });
  return ensureData(response.data, '/api/v1/dentists') as CreateDentistResponse;
}

export async function updateDentistFn(
  dentistId: string,
  body: UpdateDentistRequest
) {
  const response = await apiClient.PATCH('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } },
    body
  });
  return ensureData(
    response.data,
    `/api/v1/dentists/${dentistId}`
  ) as UpdateDentistResponse;
}

export async function deleteDentistFn(dentistId: string) {
  return apiClient.DELETE('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } }
  });
}

export async function getDentistScheduleFn(
  dentistId: string,
  params?: GetDentistScheduleQueryParams
) {
  const response = await apiClient.GET(
    '/api/v1/dentists/{dentistId}/schedule',
    {
      params: { path: { dentistId }, query: params }
    }
  );
  return ensureData(response.data, `/api/v1/dentists/${dentistId}/schedule`);
}

export async function getEligibleMembersFn() {
  const response = await apiClient.GET('/api/v1/dentists/eligible-members');
  return ensureData(response.data, '/api/v1/dentists/eligible-members');
}

export async function promoteMemberFn(body: PromoteMemberRequest) {
  const response = await apiClient.POST('/api/v1/dentists/promote-member', {
    body
  });
  return ensureData(
    response.data,
    '/api/v1/dentists/promote-member'
  ) as PromoteMemberResponse;
}
