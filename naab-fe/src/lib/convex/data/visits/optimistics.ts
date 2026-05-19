import { createOptimisticId, isOptimisticId } from '@/lib/convex/cache-updates';
import { createOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import {
  removeVisitFromCache,
  replaceVisitInCache,
  syncVisitResponseToCache
} from '@/lib/convex/data/visits/cache-updates';
import type {
  CreateVisitRequest,
  VisitResponse
} from '@/lib/convex/data/visits/types';
import type { QueryClient } from '@tanstack/react-query';

export const OPTIMISTIC_VISIT_ID_PREFIX = 'optimistic-visit:';

function isOptimisticVisitId(id: string | null | undefined): boolean {
  return isOptimisticId(id, OPTIMISTIC_VISIT_ID_PREFIX);
}

export function isOptimisticVisit(
  visit: Pick<VisitResponse, 'id' | 'isOptimistic'>
): boolean {
  return visit.isOptimistic === true || isOptimisticVisitId(visit.id);
}

function createOptimisticVisitId() {
  return createOptimisticId(OPTIMISTIC_VISIT_ID_PREFIX);
}

function buildOptimisticVisit(body: CreateVisitRequest): VisitResponse {
  const nowIso = new Date().toISOString();
  const scheduledAt = body.scheduledAt ?? null;
  const optimisticInvoiceId = body.treatmentPlanId
    ? null
    : createOptimisticInvoiceId();
  const patientName =
    body.optimisticContext?.patientName?.trim() ??
    body.title?.trim() ??
    '';

  return {
    id: createOptimisticVisitId(),
    patientId: body.patientId,
    patientName,
    dentistId: body.dentistId,
    branchId: body.branchId,
    treatmentPlanId: body.treatmentPlanId ?? null,
    organizationId: body.optimisticContext?.organizationId ?? '',
    title: body.title ?? null,
    notes: body.notes ?? null,
    treatmentPriceOverrides: body.treatmentPriceOverrides ?? {},
    dentition: body.dentition ?? 'adult',
    status: scheduledAt ? 'scheduled' : 'draft',
    scheduledAt,
    endTime: body.endTime ?? null,
    checkedInAt: null,
    completedAt: null,
    patientArrived: false,
    patientArrivedAt: null,
    lateByMinutes: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: body.optimisticContext?.dentistName ?? '',
    isDentistArchived: false,
    toothTreatments: [],
    stockItems: [],
    invoiceId: optimisticInvoiceId,
    invoiceStatus: optimisticInvoiceId ? 'pending' : null,
    invoicePaidAmount: optimisticInvoiceId ? 0 : null,
    createdAt: nowIso,
    updatedAt: nowIso,
    isOptimistic: true
  };
}

export function applyOptimisticVisitCreate(
  queryClient: QueryClient,
  body: CreateVisitRequest
): VisitResponse {
  const optimisticVisit = buildOptimisticVisit(body);
  syncVisitResponseToCache(queryClient, optimisticVisit);

  return optimisticVisit;
}

export function replaceOptimisticVisitInCache(
  queryClient: QueryClient,
  optimisticVisitId: string,
  visit: VisitResponse
): void {
  replaceVisitInCache(queryClient, optimisticVisitId, visit);
}

export function replaceOptimisticVisitCreate(
  queryClient: QueryClient,
  optimisticVisitId: string,
  visit: VisitResponse
): void {
  replaceOptimisticVisitInCache(queryClient, optimisticVisitId, {
    ...visit,
    isOptimistic: undefined
  });
}

export function rollbackOptimisticVisitCreate(
  queryClient: QueryClient,
  optimisticVisitId: string
): void {
  removeVisitFromCache(queryClient, optimisticVisitId);
}
