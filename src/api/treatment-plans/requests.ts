import { apiClient } from '@/api/openapi-instance';
import { appEnv } from '@/config/env';

import type {
  AddProcedureRequest,
  AddProcedureResponse,
  AssignProcedureStockRequest,
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  ProcedureStockItemsResponse,
  UpdateProcedureRequest,
  UpdateProcedureResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

const API_BASE_URL = appEnv.VITE_API_BASE_URL;

async function getTreatmentPlansFn(params?: GetTreatmentPlansQueryParams) {
  const response = await apiClient.GET('/api/v1/treatment-plans', {
    params: { query: params as Record<string, unknown> }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get treatment plans');
  }

  return response.data;
}

async function getTreatmentPlanFn(treatmentPlanId: string) {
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

async function createTreatmentPlanFn(body: CreateTreatmentPlanRequest) {
  const response = await apiClient.POST('/api/v1/treatment-plans', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create treatment plan');
  }

  return response.data as CreateTreatmentPlanResponse;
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

  if (response.data === undefined) {
    throw new Error('No data returned from update treatment plan');
  }

  return response.data as UpdateTreatmentPlanResponse;
}

async function deleteTreatmentPlanFn(treatmentPlanId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/treatment-plans/{treatmentPlanId}',
    {
      params: { path: { treatmentPlanId } }
    }
  );

  return response;
}

async function addProcedureFn(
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

async function updateProcedureFn(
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

async function deleteProcedureFn(treatmentPlanId: string, procedureId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/treatment-plans/{treatmentPlanId}/procedures/{procedureId}',
    {
      params: { path: { treatmentPlanId, procedureId } }
    }
  );

  return response;
}

async function getProcedureStockItemsFn(
  treatmentPlanId: string,
  procedureId: string
): Promise<ProcedureStockItemsResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/treatment-plans/${treatmentPlanId}/procedures/${procedureId}/stock-items`,
    {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    }
  );

  if (!response.ok) {
    throw new Error('Failed to get procedure stock items');
  }

  return response.json();
}

async function assignProcedureStockItemsFn(
  treatmentPlanId: string,
  procedureId: string,
  body: AssignProcedureStockRequest
): Promise<ProcedureStockItemsResponse> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/treatment-plans/${treatmentPlanId}/procedures/${procedureId}/stock-items`,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }
  );

  if (!response.ok) {
    throw new Error('Failed to assign stock items to procedure');
  }

  return response.json();
}

async function removeProcedureStockItemFn(
  treatmentPlanId: string,
  procedureId: string,
  stockItemId: string
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/treatment-plans/${treatmentPlanId}/procedures/${procedureId}/stock-items/${stockItemId}`,
    {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    }
  );

  if (!response.ok) {
    throw new Error('Failed to remove stock item from procedure');
  }
}

export const functions = {
  getTreatmentPlans: getTreatmentPlansFn,
  getTreatmentPlan: getTreatmentPlanFn,
  createTreatmentPlan: createTreatmentPlanFn,
  updateTreatmentPlan: updateTreatmentPlanFn,
  deleteTreatmentPlan: deleteTreatmentPlanFn,
  addProcedure: addProcedureFn,
  updateProcedure: updateProcedureFn,
  deleteProcedure: deleteProcedureFn,
  getProcedureStockItems: getProcedureStockItemsFn,
  assignProcedureStockItems: assignProcedureStockItemsFn,
  removeProcedureStockItem: removeProcedureStockItemFn
};

export {
  getTreatmentPlansFn,
  getTreatmentPlanFn,
  createTreatmentPlanFn,
  updateTreatmentPlanFn,
  deleteTreatmentPlanFn,
  addProcedureFn,
  updateProcedureFn,
  deleteProcedureFn,
  getProcedureStockItemsFn,
  assignProcedureStockItemsFn,
  removeProcedureStockItemFn
};
