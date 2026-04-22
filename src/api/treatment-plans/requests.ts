import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { functions as clinicSetupFunctions } from '../clinic-setup/requests';
import type {
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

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
  filters?: GetTreatmentPlansQueryParams
): Promise<TreatmentPlansListResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(convexApi.treatmentPlans.listDetailed, {
    clinicId,
    patientId: filters?.patientId,
    search: filters?.search,
    page: filters?.page,
    limit: filters?.limit,
    sortBy: filters?.sortBy,
    sortOrder: filters?.sortOrder
  });
}

async function getTreatmentPlanFn(
  treatmentPlanId: string
): Promise<TreatmentPlanResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.treatmentPlans.getDetailed,
    {
      clinicId,
      treatmentPlanId
    }
  );
}

async function createTreatmentPlanFn(
  body: CreateTreatmentPlanRequest
): Promise<CreateTreatmentPlanResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(convexApi.treatmentPlans.create, {
    clinicId,
    patientId: body.patientId,
    title: body.title,
    baseVisitId: body.baseVisitId ?? undefined
  });
}

async function updateTreatmentPlanFn(
  treatmentPlanId: string,
  body: UpdateTreatmentPlanRequest
): Promise<UpdateTreatmentPlanResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(convexApi.treatmentPlans.update, {
    clinicId,
    treatmentPlanId,
    ...(Object.prototype.hasOwnProperty.call(body, 'title')
      ? { title: body.title ?? null }
      : {})
  });
}

async function deleteTreatmentPlanFn(treatmentPlanId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(convexApi.treatmentPlans.remove, {
    clinicId,
    treatmentPlanId
  });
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
