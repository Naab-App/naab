import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

function toQueryParams(
  filters?: GetTreatmentPlansQueryParams
): Record<string, string | undefined> {
  if (!filters) return {};

  const params: Record<string, string | undefined> = {};

  if (filters.page !== undefined) params.page = String(filters.page);
  if (filters.limit !== undefined) params.limit = String(filters.limit);
  if (filters.patientId) params.patientId = filters.patientId;
  if (filters.search) params.search = filters.search;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;

  return params;
}

async function getTreatmentPlansFn(filters?: GetTreatmentPlansQueryParams) {
  const response = await apiClient.GET('/api/v1/treatment-plans', {
    params: { query: toQueryParams(filters) }
  });

  return ensureData(
    response.data as TreatmentPlansListResponse | undefined,
    '/api/v1/treatment-plans'
  );
}

async function getTreatmentPlanFn(treatmentPlanId: string) {
  const response = await apiClient.GET(
    '/api/v1/treatment-plans/{treatmentPlanId}',
    {
      params: { path: { treatmentPlanId } }
    }
  );

  return ensureData(
    response.data as TreatmentPlanResponse | undefined,
    `/api/v1/treatment-plans/${treatmentPlanId}`
  );
}

async function createTreatmentPlanFn(body: CreateTreatmentPlanRequest) {
  const response = await apiClient.POST('/api/v1/treatment-plans', { body });

  return ensureData(
    response.data as CreateTreatmentPlanResponse | undefined,
    '/api/v1/treatment-plans'
  );
}

async function updateTreatmentPlanFn(
  treatmentPlanId: string,
  body: UpdateTreatmentPlanRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/treatment-plans/{treatmentPlanId}',
    {
      params: { path: { treatmentPlanId } },
      body
    }
  );

  return ensureData(
    response.data as UpdateTreatmentPlanResponse | undefined,
    `/api/v1/treatment-plans/${treatmentPlanId}`
  );
}

async function deleteTreatmentPlanFn(treatmentPlanId: string) {
  return apiClient.DELETE('/api/v1/treatment-plans/{treatmentPlanId}', {
    params: { path: { treatmentPlanId } }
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
