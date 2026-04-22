import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { functions as clinicSetupFunctions } from '../clinic-setup/requests';

import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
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
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(convexApi.dentists.list, {
    clinicId,
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    specialization: params?.specialization,
    hasCommission: params?.hasCommission,
    sortBy: params?.sortBy,
    sortOrder: params?.sortOrder,
    mustInclude: params?.mustInclude
  });
}

async function getDentistsSummaryFn(params?: GetDentistsSummaryQueryParams) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(convexApi.dentists.summary, {
    clinicId,
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    mustInclude: params?.mustInclude
  });
}

async function getDentistFn(dentistId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(convexApi.dentists.get, {
    clinicId,
    dentistId
  });
}

async function createDentistFn(body: CreateDentistRequest) {
  const response = await apiClient.POST('/api/v1/dentists', { body });

  return ensureData(response.data, '/api/v1/dentists') as CreateDentistResponse;
}

async function updateDentistFn(dentistId: string, body: UpdateDentistRequest) {
  const clinicId = await getActiveClinicId();

  return (await requireConvexClient().mutation(convexApi.dentists.update, {
    clinicId,
    dentistId,
    ...(Object.prototype.hasOwnProperty.call(body, 'licenseNumber')
      ? { licenseNumber: body.licenseNumber ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'specialization')
      ? { specialization: body.specialization ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'phone')
      ? { phone: body.phone ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'bio')
      ? { bio: body.bio ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'commissionRate')
      ? { commissionRate: body.commissionRate }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'color')
      ? { color: body.color }
      : {})
  })) as UpdateDentistResponse;
}

async function deleteDentistFn(dentistId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(convexApi.dentists.remove, {
    clinicId,
    dentistId
  });
}

async function restoreDentistFn(dentistId: string) {
  const clinicId = await getActiveClinicId();

  return (await requireConvexClient().mutation(convexApi.dentists.restore, {
    clinicId,
    dentistId
  })) as RestoreDentistResponse;
}

async function getDentistScheduleFn(
  dentistId: string,
  params?: GetDentistScheduleQueryParams
) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(convexApi.dentists.getSchedule, {
    clinicId,
    dentistId,
    startDate: params?.startDate,
    endDate: params?.endDate
  });
}

async function getEligibleMembersFn() {
  const response = await apiClient.GET('/api/v1/dentists/eligible-members');

  return ensureData(response.data, '/api/v1/dentists/eligible-members');
}

export type PromoteMemberConvexVariables = PromoteMemberRequest & {
  clinicId: string;
};

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getActiveClinicId() {
  const activeClinic = await clinicSetupFunctions.getActiveClinic();

  if (!activeClinic) {
    throw new Error('No active clinic selected');
  }

  return activeClinic.id;
}

async function promoteMemberFn(
  body: PromoteMemberConvexVariables
): Promise<PromoteMemberResponse> {
  const dto = await requireConvexClient().mutation(
    convexApi.dentists.promoteMember,
    { clinicId: body.clinicId, memberId: body.memberId }
  );

  return dto as PromoteMemberResponse;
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
