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

  if (response.data === undefined) {
    throw new Error('No data returned from get dentists');
  }

  return response.data;
}

export async function getDentistsSummaryFn(params?: GetDentistsSummaryQueryParams) {
  const response = await apiClient.GET('/api/v1/dentists/summary', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get dentists summary');
  }

  return response.data;
}

export async function getDentistFn(dentistId: string) {
  const response = await apiClient.GET('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get dentist');
  }

  return response.data;
}

export async function createDentistFn(body: CreateDentistRequest) {
  const response = await apiClient.POST('/api/v1/dentists', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create dentist');
  }

  return response.data as CreateDentistResponse;
}

export async function updateDentistFn(dentistId: string, body: UpdateDentistRequest) {
  const response = await apiClient.PATCH('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } },
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update dentist');
  }

  return response.data as UpdateDentistResponse;
}

export async function deleteDentistFn(dentistId: string) {
  const response = await apiClient.DELETE('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } }
  });

  return response;
}

export async function getDentistScheduleFn(
  dentistId: string,
  params?: GetDentistScheduleQueryParams
) {
  const response = await apiClient.GET('/api/v1/dentists/{dentistId}/schedule', {
    params: { path: { dentistId }, query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get dentist schedule');
  }

  return response.data;
}

export async function getEligibleMembersFn() {
  const response = await apiClient.GET('/api/v1/dentists/eligible-members');

  if (response.data === undefined) {
    throw new Error('No data returned from get eligible members');
  }

  return response.data;
}

export async function promoteMemberFn(body: PromoteMemberRequest) {
  const response = await apiClient.POST('/api/v1/dentists/promote-member', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from promote member');
  }

  return response.data as PromoteMemberResponse;
}

