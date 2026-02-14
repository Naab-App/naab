import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from './types';

async function getTreatmentsFn(params?: GetTreatmentsQueryParams) {
  const response = await apiClient.GET('/api/v1/treatments', {
    params: { query: params as Record<string, unknown> }
  });

  return ensureData(response.data, '/api/v1/treatments');
}

async function getTreatmentsSummaryFn(
  params?: GetTreatmentsSummaryQueryParams
) {
  const response = await apiClient.GET('/api/v1/treatments/summary', {
    params: { query: params }
  });

  return ensureData(response.data, '/api/v1/treatments/summary');
}

async function getTreatmentFn(treatmentId: string) {
  const response = await apiClient.GET('/api/v1/treatments/{treatmentId}', {
    params: { path: { treatmentId } }
  });

  return ensureData(response.data, `/api/v1/treatments/${treatmentId}`);
}

async function createTreatmentFn(body: CreateTreatmentRequest) {
  const response = await apiClient.POST('/api/v1/treatments', { body });

  return ensureData(
    response.data,
    '/api/v1/treatments'
  ) as CreateTreatmentResponse;
}

async function updateTreatmentFn(
  treatmentId: string,
  body: UpdateTreatmentRequest
) {
  const response = await apiClient.PATCH('/api/v1/treatments/{treatmentId}', {
    params: { path: { treatmentId } },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/treatments/${treatmentId}`
  ) as UpdateTreatmentResponse;
}

export const functions = {
  getTreatments: getTreatmentsFn,
  getTreatmentsSummary: getTreatmentsSummaryFn,
  getTreatment: getTreatmentFn,
  createTreatment: createTreatmentFn,
  updateTreatment: updateTreatmentFn
};

export {
  getTreatmentsFn,
  getTreatmentsSummaryFn,
  getTreatmentFn,
  createTreatmentFn,
  updateTreatmentFn
};
