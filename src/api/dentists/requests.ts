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
  RestoreDentistResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from './types';

async function getDentistsFn(params?: GetDentistsQueryParams) {
  const response = await apiClient.GET('/api/v1/dentists', {
    params: { query: params }
  });
  return ensureData(response.data, '/api/v1/dentists');
}

async function getDentistsSummaryFn(params?: GetDentistsSummaryQueryParams) {
  const response = await apiClient.GET('/api/v1/dentists/summary', {
    params: { query: params }
  });
  return ensureData(response.data, '/api/v1/dentists/summary');
}

async function getDentistFn(dentistId: string) {
  const response = await apiClient.GET('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } }
  });
  return ensureData(response.data, `/api/v1/dentists/${dentistId}`);
}

async function createDentistFn(body: CreateDentistRequest) {
  const response = await apiClient.POST('/api/v1/dentists', { body });
  return ensureData(response.data, '/api/v1/dentists') as CreateDentistResponse;
}

async function updateDentistFn(dentistId: string, body: UpdateDentistRequest) {
  const response = await apiClient.PATCH('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } },
    body
  });
  return ensureData(
    response.data,
    `/api/v1/dentists/${dentistId}`
  ) as UpdateDentistResponse;
}

async function deleteDentistFn(dentistId: string) {
  return apiClient.DELETE('/api/v1/dentists/{dentistId}', {
    params: { path: { dentistId } }
  });
}

async function restoreDentistFn(dentistId: string) {
  const response = await apiClient.POST(
    '/api/v1/dentists/{dentistId}/restore',
    {
      params: { path: { dentistId } }
    }
  );
  return ensureData(
    response.data,
    `/api/v1/dentists/${dentistId}/restore`
  ) as RestoreDentistResponse;
}

async function getDentistScheduleFn(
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

async function getEligibleMembersFn() {
  const response = await apiClient.GET('/api/v1/dentists/eligible-members');
  return ensureData(response.data, '/api/v1/dentists/eligible-members');
}

async function promoteMemberFn(body: PromoteMemberRequest) {
  const response = await apiClient.POST('/api/v1/dentists/promote-member', {
    body
  });
  return ensureData(
    response.data,
    '/api/v1/dentists/promote-member'
  ) as PromoteMemberResponse;
}

export const functions = {
  getDentists: getDentistsFn,
  getDentistsSummary: getDentistsSummaryFn,
  getDentist: getDentistFn,
  createDentist: createDentistFn,
  updateDentist: updateDentistFn,
  deleteDentist: deleteDentistFn,
  restoreDentist: restoreDentistFn,
  getDentistSchedule: getDentistScheduleFn,
  getEligibleMembers: getEligibleMembersFn,
  promoteMember: promoteMemberFn
};

export {
  getDentistsFn,
  getDentistsSummaryFn,
  getDentistFn,
  createDentistFn,
  updateDentistFn,
  deleteDentistFn,
  restoreDentistFn,
  getDentistScheduleFn,
  getEligibleMembersFn,
  promoteMemberFn
};
