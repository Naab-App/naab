import { api as convexApi } from '@/lib/convex/api';
import type {
  GetVisitsQueryParams,
  VisitInvoiceStatus,
  VisitStatus
} from '@/lib/convex/data/visits/types';
import {
  makeConvexIdQuery,
  makeConvexQuery,
  toConvexQueryArgs
} from '@/lib/convex/query-options';
import type { FunctionArgs } from 'convex/server';

type VisitListArgs = FunctionArgs<typeof convexApi.visits.listDetailed>;

const visitListIds = {
  patientId: 'patients',
  dentistId: 'dentists'
} as const;

function toConvexVisitStatus(
  status: VisitStatus | undefined
): VisitListArgs['status'] {
  switch (status) {
    case 'draft':
    case 'scheduled':
    case 'completed':
    case 'cancelled':
    case 'no_show':
      return status;
    case 'confirmed':
    case 'in_progress':
    case 'late':
    default:
      return undefined;
  }
}

function toConvexInvoiceStatus(
  status: VisitInvoiceStatus | undefined
): VisitListArgs['invoiceStatus'] {
  switch (status) {
    case 'draft':
    case 'pending':
    case 'partial':
    case 'paid':
    case 'cancelled':
      return status;
    default:
      return undefined;
  }
}

export const queries = {
  list: makeConvexQuery<
    typeof convexApi.visits.listDetailed,
    GetVisitsQueryParams
  >(convexApi.visits.listDetailed, {
    ids: visitListIds,
    mapArgs: (params) => ({
      ...toConvexQueryArgs<VisitListArgs, GetVisitsQueryParams>(
        params,
        visitListIds
      ),
      status: toConvexVisitStatus(params?.status),
      invoiceStatus: toConvexInvoiceStatus(params?.invoiceStatus)
    })
  }),

  detail: makeConvexIdQuery(convexApi.visits.getDetailed, 'visitId', 'visits'),

  toothHistory: makeConvexIdQuery(
    convexApi.visits.getToothHistoryByPatient,
    'patientId',
    'patients'
  ),

  punctuality: makeConvexIdQuery(
    convexApi.visits.getPatientPunctuality,
    'patientId',
    'patients'
  )
};

export const toVisitListRequestArgs = queries.list.args;
export const toVisitRequestArgs = queries.detail.args;
export const toToothHistoryRequestArgs = queries.toothHistory.args;
export const toPatientPunctualityRequestArgs = queries.punctuality.args;
