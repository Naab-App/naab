import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { functions as clinicSetupFunctions } from '@/lib/convex/data/requests/clinic-setup';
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
  VisitResponse,
  VisitStatus
} from '@/lib/convex/api';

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

function parseOptionalTimestamp(value: string | null | undefined) {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }

  return Date.parse(value);
}

function toConvexVisitStatus(status: VisitStatus | undefined) {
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
      return 'scheduled';
  }
}

function toConvexInvoiceStatus(
  status: VisitListFilters['invoiceStatus']
): 'draft' | 'pending' | 'partial' | 'paid' | 'cancelled' | undefined {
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

function findToothTreatment(
  visit: VisitResponse,
  toothTreatmentId: string
): ToothTreatmentResponse {
  const treatment = visit.toothTreatments.find(
    (item) => item.id === toothTreatmentId
  );

  if (!treatment) {
    throw new Error(`Tooth treatment ${toothTreatmentId} was not found`);
  }

  return treatment;
}

async function getVisitsFn(
  filters: VisitListFilters
): Promise<VisitListResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.visits.listDetailed,
    castConvexArgs<FunctionArgs<typeof convexApi.visits.listDetailed>>({
      clinicId,
      patientId: filters.patientId,
      dentistId: filters.dentistId,
      status: toConvexVisitStatus(filters.status),
      date: filters.date,
      start: filters.start,
      end: filters.end,
      excludeFinished: filters.excludeFinished,
      upcomingOnly: filters.upcomingOnly,
      unpaidOnly: filters.unpaidOnly,
      invoiceStatus: toConvexInvoiceStatus(filters.invoiceStatus),
      page: filters.page,
      limit: filters.limit,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder
    })
  );
}

async function getVisitFn(visitId: string): Promise<VisitResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.visits.getDetailed,
    castConvexArgs<FunctionArgs<typeof convexApi.visits.getDetailed>>({
      clinicId,
      visitId
    })
  );
}

async function createVisitFn(body: CreateVisitRequest): Promise<VisitResponse> {
  const clinicId = await getActiveClinicId();
  const created = (await requireConvexClient().mutation(
    convexApi.visits.create,
    castConvexArgs<FunctionArgs<typeof convexApi.visits.create>>({
      clinicId,
      patientId: body.patientId,
      dentistId: body.dentistId,
      branchId: body.branchId,
      treatmentPlanId: body.treatmentPlanId ?? undefined,
      title: body.title ?? undefined,
      notes: body.notes ?? undefined,
      scheduledAt: parseOptionalTimestamp(body.scheduledAt),
      endTime: parseOptionalTimestamp(body.endTime)
    })
  )) as unknown as { visitId: string };

  return await getVisitFn(created.visitId);
}

async function updateVisitFn(
  visitId: string,
  body: UpdateVisitRequest
): Promise<VisitResponse> {
  const clinicId = await getActiveClinicId();
  await requireConvexClient().mutation(
    convexApi.visits.update,
    castConvexArgs<FunctionArgs<typeof convexApi.visits.update>>({
      clinicId,
      visitId,
      ...(Object.prototype.hasOwnProperty.call(body, 'title')
        ? { title: body.title ?? null }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'notes')
        ? { notes: body.notes ?? null }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'status')
        ? { status: toConvexVisitStatus(body.status) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'scheduledAt')
        ? { scheduledAt: parseOptionalTimestamp(body.scheduledAt) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'endTime')
        ? { endTime: parseOptionalTimestamp(body.endTime) }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'dentistId')
        ? { dentistId: body.dentistId }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'branchId')
        ? { branchId: body.branchId }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'cancellationReason')
        ? { cancellationReason: body.cancellationReason ?? null }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(body, 'patientArrivedAt')
        ? { patientArrivedAt: parseOptionalTimestamp(body.patientArrivedAt) }
        : {})
    })
  );

  return await getVisitFn(visitId);
}

async function deleteVisitFn(visitId: string) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.visits.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.visits.remove>>({
      clinicId,
      visitId
    })
  );
}

async function addToothTreatmentFn(
  visitId: string,
  body: AddToothTreatmentRequest
): Promise<ToothTreatmentResponse> {
  const clinicId = await getActiveClinicId();
  const created = (await requireConvexClient().mutation(
    convexApi.visits.addToothTreatment,
    castConvexArgs<FunctionArgs<typeof convexApi.visits.addToothTreatment>>({
      clinicId,
      visitId,
      treatmentId: body.treatmentId,
      toothNumber: body.toothNumber,
      priceOverride: body.priceOverride ?? undefined
    })
  )) as unknown as { visitToothTreatmentId: string };
  const visit = await getVisitFn(visitId);

  return findToothTreatment(visit, created.visitToothTreatmentId);
}

async function updateToothTreatmentFn(
  visitId: string,
  toothTreatmentId: string,
  body: UpdateToothTreatmentRequest
): Promise<ToothTreatmentResponse> {
  const clinicId = await getActiveClinicId();
  await requireConvexClient().mutation(
    convexApi.visits.updateToothTreatment,
    castConvexArgs<
      FunctionArgs<typeof convexApi.visits.updateToothTreatment>
    >({
      clinicId,
      visitToothTreatmentId: toothTreatmentId,
      ...(Object.prototype.hasOwnProperty.call(body, 'priceOverride')
        ? { priceOverride: body.priceOverride ?? null }
        : {})
    })
  );
  const visit = await getVisitFn(visitId);

  return findToothTreatment(visit, toothTreatmentId);
}

async function removeToothTreatmentFn(
  _visitId: string,
  toothTreatmentId: string
) {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().mutation(
    convexApi.visits.removeToothTreatment,
    castConvexArgs<
      FunctionArgs<typeof convexApi.visits.removeToothTreatment>
    >({
      clinicId,
      visitToothTreatmentId: toothTreatmentId
    })
  );
}

async function getToothHistoryFn(
  patientId: string
): Promise<ToothHistoryResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.visits.getToothHistoryByPatient,
    castConvexArgs<
      FunctionArgs<typeof convexApi.visits.getToothHistoryByPatient>
    >({
      clinicId,
      patientId
    })
  );
}

async function getPatientPunctualityFn(
  patientId: string
): Promise<PatientPunctualityResponse> {
  const clinicId = await getActiveClinicId();

  return await requireConvexClient().query(
    convexApi.visits.getPatientPunctuality,
    castConvexArgs<
      FunctionArgs<typeof convexApi.visits.getPatientPunctuality>
    >({
      clinicId,
      patientId
    })
  );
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

async function batchSyncFn(body: BatchSyncRequest): Promise<BatchSyncResponse> {
  const clinicId = await getActiveClinicId();
  const { preAppliedPatientPriceDelta: _preApplied, ...payload } = body;

  return await requireConvexClient().mutation(
    convexApi.visits.batchSync,
    {
      clinicId,
      ...payload
    } as FunctionArgs<typeof convexApi.visits.batchSync>
  );
}

export const functions = {
  getVisits: getVisitsFn,
  getVisit: getVisitFn,
  createVisit: createVisitFn,
  updateVisit: updateVisitFn,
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
  deleteVisitFn,
  addToothTreatmentFn,
  updateToothTreatmentFn,
  removeToothTreatmentFn,
  getToothHistoryFn,
  getPatientPunctualityFn,
  syncVisitInvoicesFn,
  batchSyncFn
};
