import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { functions as clinicSetupFunctions } from '@/lib/convex/data/requests/clinic-setup';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  EligibleMembersResponse,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  PromoteMemberRequest,
  PromoteMemberResponse,
  RestoreDentistResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from '@/lib/convex/api';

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

async function getDentistsFn(params?: GetDentistsQueryParams) {
  await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.dentists.list,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.list>>({
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      specialization: params?.specialization,
      hasCommission: params?.hasCommission,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      mustInclude: params?.mustInclude
    })
  );
}

async function getDentistsSummaryFn(params?: GetDentistsSummaryQueryParams) {
  await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.dentists.summary,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.summary>>({
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      mustInclude: params?.mustInclude
    })
  );
}

async function getDentistFn(dentistId: string) {
  await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.dentists.get,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.get>>({ dentistId })
  );
}

async function createDentistFn(
  body: CreateDentistRequest
): Promise<CreateDentistResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().mutation(
    convexApi.dentists.create,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.create>>({
      memberId: body.memberId,
      licenseNumber: body.licenseNumber ?? null,
      specialization: body.specialization ?? null,
      phone: body.phone ?? null,
      bio: body.bio ?? null
    })
  )) as CreateDentistResponse;
}

async function updateDentistFn(
  dentistId: string,
  body: UpdateDentistRequest
): Promise<UpdateDentistResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().mutation(
    convexApi.dentists.update,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.update>>({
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
    })
  )) as UpdateDentistResponse;
}

async function deleteDentistFn(dentistId: string) {
  await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.dentists.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.remove>>({ dentistId })
  );
}

async function restoreDentistFn(
  dentistId: string
): Promise<RestoreDentistResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().mutation(
    convexApi.dentists.restore,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.restore>>({ dentistId })
  )) as RestoreDentistResponse;
}

async function getDentistScheduleFn(
  dentistId: string,
  params?: GetDentistScheduleQueryParams
) {
  await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.dentists.getSchedule,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.getSchedule>>({
      dentistId,
      startDate: params?.startDate,
      endDate: params?.endDate
    })
  );
}

async function getEligibleMembersFn(): Promise<EligibleMembersResponse> {
  await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.dentists.eligibleMembers,
    {}
  );
}

export type PromoteMemberConvexVariables = PromoteMemberRequest;

async function promoteMemberFn(
  body: PromoteMemberConvexVariables
): Promise<PromoteMemberResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().mutation(
    convexApi.dentists.promoteMember,
    castConvexArgs<FunctionArgs<typeof convexApi.dentists.promoteMember>>({
      memberId: body.memberId
    })
  )) as PromoteMemberResponse;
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
