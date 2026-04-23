import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import type { UnbrandConvexIds } from '@/lib/convex/unbrand-convex-ids';
import { functions as clinicSetupFunctions } from '@/lib/convex/data/requests/clinic-setup';
import type {
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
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

async function getTreatmentPlansFn(
  filters?: UnbrandConvexIds<GetTreatmentPlansQueryParams>
): Promise<TreatmentPlansListResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().query(
    convexApi.treatmentPlans.listDetailed,
    castConvexArgs<
      FunctionArgs<typeof convexApi.treatmentPlans.listDetailed>
    >({
      patientId: filters?.patientId,
      search: filters?.search,
      page: filters?.page,
      limit: filters?.limit,
      sortBy: filters?.sortBy,
      sortOrder: filters?.sortOrder
    })
  )) as TreatmentPlansListResponse;
}

async function getTreatmentPlanFn(
  treatmentPlanId: string
): Promise<TreatmentPlanResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().query(
    convexApi.treatmentPlans.getDetailed,
    castConvexArgs<
      FunctionArgs<typeof convexApi.treatmentPlans.getDetailed>
    >({ treatmentPlanId })
  )) as TreatmentPlanResponse;
}

async function createTreatmentPlanFn(
  body: CreateTreatmentPlanRequest
): Promise<CreateTreatmentPlanResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().mutation(
    convexApi.treatmentPlans.create,
    castConvexArgs<FunctionArgs<typeof convexApi.treatmentPlans.create>>({
      patientId: body.patientId,
      title: body.title,
      notes: body.notes ?? undefined,
      dentistId: body.dentistId,
      baseVisitId: body.baseVisitId ?? undefined
    })
  )) as CreateTreatmentPlanResponse;
}

async function updateTreatmentPlanFn(
  treatmentPlanId: string,
  body: UpdateTreatmentPlanRequest
): Promise<UpdateTreatmentPlanResponse> {
  await getActiveClinicId();

  return (await requireConvexClient().mutation(
    convexApi.treatmentPlans.update,
    castConvexArgs<FunctionArgs<typeof convexApi.treatmentPlans.update>>({
      treatmentPlanId,
      ...(Object.prototype.hasOwnProperty.call(body, 'title')
        ? { title: body.title ?? null }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'notes')
        ? { notes: body.notes ?? null }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'dentistId')
        ? { dentistId: body.dentistId }
        : {})
    })
  )) as UpdateTreatmentPlanResponse;
}

async function deleteTreatmentPlanFn(treatmentPlanId: string) {
  await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.treatmentPlans.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.treatmentPlans.remove>>({
      treatmentPlanId
    })
  );
}

export const functions = {
  getTreatmentPlans: getTreatmentPlansFn,
  getTreatmentPlan: getTreatmentPlanFn,
  createTreatmentPlan: createTreatmentPlanFn,
  updateTreatmentPlan: updateTreatmentPlanFn,
  deleteTreatmentPlan: deleteTreatmentPlanFn
};

export {
  createTreatmentPlanFn,
  deleteTreatmentPlanFn,
  getTreatmentPlanFn,
  getTreatmentPlansFn,
  updateTreatmentPlanFn
};
