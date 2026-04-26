import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toPatientPunctualityRequestArgs,
  toToothHistoryRequestArgs,
  toVisitListRequestArgs,
  toVisitRequestArgs
} from '@/lib/convex/data/visits/queries';
import type {
  GetVisitsQueryParams,
  PatientPunctualityResponse,
  SyncVisitInvoicesRequest,
  SyncVisitInvoicesResponse,
  ToothHistoryResponse,
  VisitListResponse,
  VisitResponse
} from '@/lib/convex/data/visits/types';

async function getVisitsFn(
  params?: GetVisitsQueryParams
): Promise<VisitListResponse> {
  return (await requireConvexClient().query(
    convexApi.visits.listDetailed,
    toVisitListRequestArgs(params)
  )) as VisitListResponse;
}

async function getVisitFn(visitId: string): Promise<VisitResponse> {
  return (await requireConvexClient().query(
    convexApi.visits.getDetailed,
    toVisitRequestArgs(visitId)
  )) as VisitResponse;
}

async function getToothHistoryFn(
  patientId: string
): Promise<ToothHistoryResponse> {
  return (await requireConvexClient().query(
    convexApi.visits.getToothHistoryByPatient,
    toToothHistoryRequestArgs(patientId)
  )) as ToothHistoryResponse;
}

async function getPatientPunctualityFn(
  patientId: string
): Promise<PatientPunctualityResponse> {
  return (await requireConvexClient().query(
    convexApi.visits.getPatientPunctuality,
    toPatientPunctualityRequestArgs(patientId)
  )) as PatientPunctualityResponse;
}

async function syncVisitInvoicesFn(
  body: SyncVisitInvoicesRequest
): Promise<SyncVisitInvoicesResponse> {
  const visits = await getVisitsFn({
    patientId: body.patientId,
    limit: 500,
    sortBy: 'scheduledAt',
    sortOrder: 'asc'
  });

  return { data: visits.data };
}

export const functions = {
  getVisits: getVisitsFn,
  getVisit: getVisitFn,
  getToothHistory: getToothHistoryFn,
  getPatientPunctuality: getPatientPunctualityFn,
  syncVisitInvoices: syncVisitInvoicesFn
};

export {
  getPatientPunctualityFn,
  getToothHistoryFn,
  getVisitFn,
  getVisitsFn,
  syncVisitInvoicesFn
};
