import { apiClient } from '@/api/openapi-instance';

import type {
  AddProcedureRequest,
  AddProcedureResponse,
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  UpdateProcedureRequest,
  UpdateProcedureResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

export async function getTreatmentPlansFn(
  params?: GetTreatmentPlansQueryParams
) {
  const response = await apiClient.GET('/api/v1/treatment-plans', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get treatment plans');
  }

  return response.data;
}

export async function getTreatmentPlanFn(treatmentPlanId: string) {
  const response = await apiClient.GET(
    '/api/v1/treatment-plans/{treatmentPlanId}',
    {
      params: { path: { treatmentPlanId } }
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get treatment plan');
  }

  return response.data;
}

export async function createTreatmentPlanFn(body: CreateTreatmentPlanRequest) {
  const response = await apiClient.POST('/api/v1/treatment-plans', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create treatment plan');
  }

  return response.data as CreateTreatmentPlanResponse;
}

export async function updateTreatmentPlanFn(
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

  if (response.data === undefined) {
    throw new Error('No data returned from update treatment plan');
  }

  return response.data as UpdateTreatmentPlanResponse;
}

export async function deleteTreatmentPlanFn(treatmentPlanId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/treatment-plans/{treatmentPlanId}',
    {
      params: { path: { treatmentPlanId } }
    }
  );

  return response;
}

export async function addProcedureFn(
  treatmentPlanId: string,
  body: AddProcedureRequest
) {
  const response = await apiClient.POST(
    '/api/v1/treatment-plans/{treatmentPlanId}/procedures',
    {
      params: { path: { treatmentPlanId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from add procedure');
  }

  return response.data as AddProcedureResponse;
}

export async function updateProcedureFn(
  treatmentPlanId: string,
  procedureId: string,
  body: UpdateProcedureRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/treatment-plans/{treatmentPlanId}/procedures/{procedureId}',
    {
      params: { path: { treatmentPlanId, procedureId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from update procedure');
  }

  return response.data as UpdateProcedureResponse;
}

export async function deleteProcedureFn(
  treatmentPlanId: string,
  procedureId: string
) {
  const response = await apiClient.DELETE(
    '/api/v1/treatment-plans/{treatmentPlanId}/procedures/{procedureId}',
    {
      params: { path: { treatmentPlanId, procedureId } }
    }
  );

  return response;
}
