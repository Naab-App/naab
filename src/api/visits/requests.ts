import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';
import type {
  AddToothTreatmentRequest,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  PatientPunctualityResponse,
  SyncVisitInvoicesRequest,
  SyncVisitInvoicesResponse,
  ToothHistoryResponse,
  ToothTreatmentResponse,
  UpdateToothTreatmentRequest,
  UpdateVisitRequest,
  VisitListFilters,
  VisitListResponse,
  VisitResponse
} from './types';

function toQueryParams(
  filters: VisitListFilters
): Record<string, string | undefined> {
  const params: Record<string, string | undefined> = {};

  if (filters.patientId) params.patientId = filters.patientId;
  if (filters.dentistId) params.dentistId = filters.dentistId;
  if (filters.status) params.status = filters.status;
  if (filters.date) params.date = filters.date;
  if (filters.start) params.start = filters.start;
  if (filters.end) params.end = filters.end;
  if (filters.excludeFinished !== undefined)
    params.excludeFinished = String(filters.excludeFinished);
  if (filters.upcomingOnly !== undefined)
    params.upcomingOnly = String(filters.upcomingOnly);
  if (filters.unpaidOnly !== undefined)
    params.unpaidOnly = String(filters.unpaidOnly);
  if (filters.page !== undefined) params.page = String(filters.page);
  if (filters.limit !== undefined) params.limit = String(filters.limit);
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;

  return params;
}

async function getVisitsFn(filters: VisitListFilters) {
  const response = await apiClient.GET(
    '/api/v1/visits' as never,
    {
      params: { query: toQueryParams(filters) }
    } as never
  );

  return ensureData(
    response.data as VisitListResponse | undefined,
    '/api/v1/visits'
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

async function checkInVisitFn(visitId: string) {
  const response = await apiClient.POST(
    '/api/v1/visits/{visitId}/check-in' as never,
    {
      params: { path: { visitId } }
    } as never
  );

  return ensureData(
    response.data as VisitResponse | undefined,
    `/api/v1/visits/${visitId}/check-in`
  );
}

async function markVisitNoShowFn(visitId: string) {
  const response = await apiClient.PUT(
    '/api/v1/visits/{visitId}' as never,
    {
      params: { path: { visitId } },
      body: { status: 'no_show' }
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

async function getPatientPunctualityFn(patientId: string) {
  const response = await apiClient.GET(
    '/api/v1/visits/patient/{patientId}/punctuality' as never,
    {
      params: { path: { patientId } }
    } as never
  );

  return ensureData(
    response.data as PatientPunctualityResponse | undefined,
    `/api/v1/visits/patient/${patientId}/punctuality`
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
  getVisit: getVisitFn,
  createVisit: createVisitFn,
  updateVisit: updateVisitFn,
  checkInVisit: checkInVisitFn,
  markVisitNoShow: markVisitNoShowFn,
  deleteVisit: deleteVisitFn,
  addToothTreatment: addToothTreatmentFn,
  updateToothTreatment: updateToothTreatmentFn,
  removeToothTreatment: removeToothTreatmentFn,
  getToothHistory: getToothHistoryFn,
  getPatientPunctuality: getPatientPunctualityFn,
  syncVisitInvoices: syncVisitInvoicesFn,
  batchSync: batchSyncFn
};

export {
  getVisitsFn,
  getVisitFn,
  createVisitFn,
  updateVisitFn,
  checkInVisitFn,
  markVisitNoShowFn,
  deleteVisitFn,
  addToothTreatmentFn,
  updateToothTreatmentFn,
  removeToothTreatmentFn,
  getToothHistoryFn,
  getPatientPunctualityFn,
  syncVisitInvoicesFn,
  batchSyncFn
};
