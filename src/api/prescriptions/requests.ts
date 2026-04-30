import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  CreatePrescriptionRequest,
  PrescriptionListFilters,
  PrescriptionListResponse,
  PrescriptionResponse,
  UpdatePrescriptionRequest
} from './types';

function toQueryParams(
  filters: PrescriptionListFilters
): Record<string, string | undefined> {
  const params: Record<string, string | undefined> = {};

  if (filters.patientId) params.patientId = filters.patientId;
  if (filters.status) params.status = filters.status;
  if (filters.search) params.search = filters.search;
  if (filters.filter) params.filter = filters.filter;
  if (filters.page !== undefined) params.page = String(filters.page);
  if (filters.limit !== undefined) params.limit = String(filters.limit);
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;

  return params;
}

async function getPrescriptionsFn(filters: PrescriptionListFilters) {
  const response = await apiClient.GET(
    '/api/v1/medicines' as never,
    {
      params: { query: toQueryParams(filters) }
    } as never
  );

  return ensureData(
    response.data as PrescriptionListResponse | undefined,
    '/api/v1/medicines'
  );
}

async function getPrescriptionFn(prescriptionId: string) {
  const response = await apiClient.GET(
    '/api/v1/medicines/{medicineId}' as never,
    {
      params: { path: { medicineId: prescriptionId } }
    } as never
  );

  return ensureData(
    response.data as PrescriptionResponse | undefined,
    `/api/v1/medicines/${prescriptionId}`
  );
}

async function createPrescriptionFn(body: CreatePrescriptionRequest) {
  const response = await apiClient.POST(
    '/api/v1/medicines' as never,
    {
      body
    } as never
  );

  return ensureData(
    response.data as PrescriptionResponse | undefined,
    '/api/v1/medicines'
  );
}

async function updatePrescriptionFn(
  prescriptionId: string,
  body: UpdatePrescriptionRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/medicines/{medicineId}' as never,
    {
      params: { path: { medicineId: prescriptionId } },
      body
    } as never
  );

  return ensureData(
    response.data as PrescriptionResponse | undefined,
    `/api/v1/medicines/${prescriptionId}`
  );
}

async function deletePrescriptionFn(prescriptionId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/medicines/{medicineId}' as never,
    {
      params: { path: { medicineId: prescriptionId } }
    } as never
  );

  return ensureData(
    response.data as { success: true } | undefined,
    `/api/v1/medicines/${prescriptionId}`
  );
}

export {
  getPrescriptionsFn,
  getPrescriptionFn,
  createPrescriptionFn,
  updatePrescriptionFn,
  deletePrescriptionFn
};

export const functions = {
  getPrescriptions: getPrescriptionsFn,
  getPrescription: getPrescriptionFn,
  createPrescription: createPrescriptionFn,
  updatePrescription: updatePrescriptionFn,
  deletePrescription: deletePrescriptionFn
};
