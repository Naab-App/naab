import { ensureData } from '@/api/common';
import { apiClient } from '@/api/openapi-instance';

import type {
  AddToothTreatmentRequest,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  GetVisitsByDateParams,
  GetVisitsByDateRangeParams,
  GetVisitsQueryParams,
  SyncVisitInvoicesRequest,
  SyncVisitInvoicesResponse,
  ToothHistoryResponse,
  ToothTreatmentResponse,
  UpdateToothTreatmentRequest,
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse
} from './types';

async function getVisitsFn(params: GetVisitsQueryParams) {
  const response = await apiClient.GET(
    '/api/v1/visits' as never,
    {
      params: { query: params }
    } as never
  );
  return ensureData(
    response.data as { data: VisitResponse[] } | undefined,
    '/api/v1/visits'
  );
}

async function getVisitsByDateRangeFn(params: GetVisitsByDateRangeParams) {
  const response = await apiClient.GET(
    '/api/v1/visits/by-date-range' as never,
    {
      params: { query: params }
    } as never
  );
  return ensureData(
    response.data as VisitListResponse | undefined,
    '/api/v1/visits/by-date-range'
  );
}

async function getVisitsByDateFn(params: GetVisitsByDateParams) {
  const response = await apiClient.GET(
    '/api/v1/visits/by-date' as never,
    {
      params: { query: params }
    } as never
  );
  return ensureData(
    response.data as VisitListResponse | undefined,
    '/api/v1/visits/by-date'
  );
}

async function getVisitFn(visitId: string) {
  const response = await apiClient.GET(
    '/api/v1/visits/{visitId}' as never,
    {
      params: { path: { visitId } }
    } as never
  );
  return ensureData(
    response.data as VisitResponse | undefined,
    `/api/v1/visits/${visitId}`
  );
}

async function createVisitFn(body: CreateVisitRequest) {
  const response = await apiClient.POST(
    '/api/v1/visits' as never,
    { body } as never
  );
  return ensureData(
    response.data as VisitResponse | undefined,
    '/api/v1/visits'
  );
}

async function updateVisitFn(visitId: string, body: UpdateVisitRequest) {
  const response = await apiClient.PATCH(
    '/api/v1/visits/{visitId}' as never,
    {
      params: { path: { visitId } },
      body
    } as never
  );
  return ensureData(
    response.data as VisitResponse | undefined,
    `/api/v1/visits/${visitId}`
  );
}

async function deleteVisitFn(visitId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/visits/{visitId}' as never,
    {
      params: { path: { visitId } }
    } as never
  );
  return response;
}

async function addToothTreatmentFn(
  visitId: string,
  body: AddToothTreatmentRequest
) {
  const response = await apiClient.POST(
    '/api/v1/visits/{visitId}/tooth-treatments' as never,
    {
      params: { path: { visitId } },
      body
    } as never
  );
  return ensureData(
    response.data as ToothTreatmentResponse | undefined,
    `/api/v1/visits/${visitId}/tooth-treatments`
  );
}

async function updateToothTreatmentFn(
  visitId: string,
  toothTreatmentId: string,
  body: UpdateToothTreatmentRequest
) {
  const response = await apiClient.PATCH(
    '/api/v1/visits/{visitId}/tooth-treatments/{toothTreatmentId}' as never,
    {
      params: { path: { visitId, toothTreatmentId } },
      body
    } as never
  );
  return ensureData(
    response.data as ToothTreatmentResponse | undefined,
    `/api/v1/visits/${visitId}/tooth-treatments/${toothTreatmentId}`
  );
}

async function removeToothTreatmentFn(
  visitId: string,
  toothTreatmentId: string
) {
  const response = await apiClient.DELETE(
    '/api/v1/visits/{visitId}/tooth-treatments/{toothTreatmentId}' as never,
    {
      params: { path: { visitId, toothTreatmentId } }
    } as never
  );
  return response;
}

async function getToothHistoryFn(patientId: string) {
  const response = await apiClient.GET(
    '/api/v1/visits/patient/{patientId}/tooth-history' as never,
    {
      params: { path: { patientId } }
    } as never
  );
  return ensureData(
    response.data as ToothHistoryResponse | undefined,
    `/api/v1/visits/patient/${patientId}/tooth-history`
  );
}

async function syncVisitInvoicesFn(body: SyncVisitInvoicesRequest) {
  const response = await apiClient.POST(
    '/api/v1/visits/sync-invoices' as never,
    {
      body: body as never
    } as never
  );
  return ensureData(
    response.data as SyncVisitInvoicesResponse | undefined,
    '/api/v1/visits/sync-invoices'
  );
}

async function batchSyncFn(body: BatchSyncRequest) {
  const response = await apiClient.POST(
    '/api/v1/visits/batch-sync' as never,
    {
      body: body as never
    } as never
  );
  return ensureData(
    response.data as BatchSyncResponse | undefined,
    '/api/v1/visits/batch-sync'
  );
}

export const functions = {
  getVisits: getVisitsFn,
  getVisitsByDateRange: getVisitsByDateRangeFn,
  getVisitsByDate: getVisitsByDateFn,
  getVisit: getVisitFn,
  createVisit: createVisitFn,
  updateVisit: updateVisitFn,
  deleteVisit: deleteVisitFn,
  addToothTreatment: addToothTreatmentFn,
  updateToothTreatment: updateToothTreatmentFn,
  removeToothTreatment: removeToothTreatmentFn,
  getToothHistory: getToothHistoryFn,
  syncVisitInvoices: syncVisitInvoicesFn,
  batchSync: batchSyncFn
};

export {
  getVisitsFn,
  getVisitsByDateRangeFn,
  getVisitsByDateFn,
  getVisitFn,
  createVisitFn,
  updateVisitFn,
  deleteVisitFn,
  addToothTreatmentFn,
  updateToothTreatmentFn,
  removeToothTreatmentFn,
  getToothHistoryFn,
  syncVisitInvoicesFn,
  batchSyncFn
};
