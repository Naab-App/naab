import type { QueryClient } from '@tanstack/react-query';
import {
  invalidateDentistPatients,
  optimisticallyAdjustDentistPatientCount,
  restoreDentistPatientCount
} from '../dashboard/cache-utils';
import { dashboardKeys } from '../dashboard/keys';
import { invoicesKeys } from '../invoices/keys';
import type { InvoiceListItem, InvoiceListResponse } from '../invoices/types';
import { patientsKeys } from '../patients/keys';
import type { PatientResponse } from '../patients/types';
import { keys } from './keys';
import type {
  CreateVisitRequest,
  GetVisitsQueryParams,
  SyncVisitInvoicesResponse,
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse,
  VisitStatus
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export interface UpdateVisitMutationVariables {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
}

export interface VisitOptimisticContext {
  previousVisitLists: Map<string, VisitListResponse>;
  previousDentistPatientCounts: Map<string, number | undefined>;
  previousPatientDetail?: PatientResponse;
  previousVisitDetail?: VisitResponse;
}

function saveVisitLists(
  queryClient: QueryClient
): Map<string, VisitListResponse> {
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });

  return new Map(
    listQueries
      .filter(([, data]) => data !== undefined)
      .map(([queryKey, data]) => [
        JSON.stringify(queryKey),
        data as VisitListResponse
      ])
  );
}

function restoreVisitLists(
  queryClient: QueryClient,
  previousLists: Map<string, VisitListResponse>
): void {
  for (const [serializedKey, data] of previousLists) {
    const queryKey = JSON.parse(serializedKey) as readonly unknown[];
    queryClient.setQueryData(queryKey, data);
  }
}

function findVisitInCachedLists(
  previousLists: Map<string, VisitListResponse>,
  visitId: string
): VisitResponse | undefined {
  for (const [, listData] of previousLists) {
    const visit = listData.data.find((item) => item.id === visitId);
    if (visit) return visit;
  }

  return undefined;
}

function restoreDentistPatientCounts(
  queryClient: QueryClient,
  previousCounts: Map<string, number | undefined>
): void {
  for (const [dentistId, previousCount] of previousCounts) {
    restoreDentistPatientCount(queryClient, dentistId, previousCount);
  }
}

function updateAllVisitListFamilies(
  queryClient: QueryClient,
  updater: (old: VisitListResponse | undefined) => VisitListResponse | undefined
): void {
  queryClient.setQueriesData<VisitListResponse>(
    { queryKey: keys.lists() },
    updater
  );
}

export async function onMutateCreateVisit(
  queryClient: QueryClient,
  variables: CreateVisitRequest
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
  await queryClient.cancelQueries({
    queryKey: dashboardKeys.dentistPatients(variables.dentistId)
  });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();

  const cachedPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(variables.patientId)
  );
  const cachedPatientName = cachedPatientDetail?.fullName ?? null;
  const trimmedInputTitle =
    typeof variables.title === 'string' ? variables.title.trim() : '';
  const optimisticTitle =
    trimmedInputTitle.length > 0 ? trimmedInputTitle : cachedPatientName;

  const optimisticDentistName =
    Array.from(previousVisitLists.values())
      .flatMap((list) => list.data)
      .find((visit) => visit.dentistId === variables.dentistId)?.dentistName ??
    null;

  const optimisticVisit: VisitResponse = {
    id: crypto.randomUUID(),
    patientId: variables.patientId,
    dentistId: variables.dentistId,
    branchId: variables.branchId,
    organizationId: '',
    title: optimisticTitle,
    notes: variables.notes ?? null,
    treatmentPriceOverrides: {},
    status: 'draft',
    scheduledAt: variables.scheduledAt ?? null,
    endTime: variables.endTime ?? null,
    completedAt: null,
    cancellationReason: null,
    totalPrice: 0,
    dentistName: optimisticDentistName,
    toothTreatments: [],
    stockItems: [],
    invoiceId: null,
    invoiceStatus: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    if (params?.patientId && params.patientId !== variables.patientId) {
      continue;
    }
    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) return old;

      return { ...old, data: [optimisticVisit, ...old.data] };
    });
  }

  const previousCount = optimisticallyAdjustDentistPatientCount(
    queryClient,
    variables.dentistId,
    1
  );
  previousDentistPatientCounts.set(variables.dentistId, previousCount);

  return { previousVisitLists, previousDentistPatientCounts };
}

export async function onMutateUpdateVisit(
  queryClient: QueryClient,
  variables: UpdateVisitMutationVariables
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();
  const previousVisitDetail = queryClient.getQueryData<VisitResponse>(
    keys.detail(variables.visitId)
  );

  const listUpdater = (old: VisitListResponse | undefined) => {
    if (!old) return old;

    return {
      ...old,
      data: old.data.map((item) =>
        item.id === variables.visitId
          ? {
              ...item,
              ...variables.body,
              updatedAt: new Date().toISOString()
            }
          : item
      )
    };
  };
  updateAllVisitListFamilies(queryClient, listUpdater);

  if (previousVisitDetail) {
    queryClient.setQueryData<VisitResponse>(keys.detail(variables.visitId), {
      ...previousVisitDetail,
      ...variables.body,
      updatedAt: new Date().toISOString()
    });
  }

  if (variables.body.dentistId) {
    const existingVisit = findVisitInCachedLists(
      previousVisitLists,
      variables.visitId
    );
    const oldDentistId = existingVisit?.dentistId;
    const newDentistId = variables.body.dentistId;

    if (oldDentistId && oldDentistId !== newDentistId) {
      await queryClient.cancelQueries({
        queryKey: dashboardKeys.dentistPatients(oldDentistId)
      });
      await queryClient.cancelQueries({
        queryKey: dashboardKeys.dentistPatients(newDentistId)
      });

      const previousOld = optimisticallyAdjustDentistPatientCount(
        queryClient,
        oldDentistId,
        -1
      );
      previousDentistPatientCounts.set(oldDentistId, previousOld);

      const previousNew = optimisticallyAdjustDentistPatientCount(
        queryClient,
        newDentistId,
        1
      );
      previousDentistPatientCounts.set(newDentistId, previousNew);
    }
  }

  let previousPatientDetail: PatientResponse | undefined;
  if (variables.body.status) {
    const existingVisit = findVisitInCachedLists(
      previousVisitLists,
      variables.visitId
    );
    const oldStatus: VisitStatus | undefined = existingVisit?.status;
    const newStatus: VisitStatus = variables.body.status as VisitStatus;
    const wasLate = oldStatus === 'late';
    const isNowLate = newStatus === 'late';

    if (wasLate !== isNowLate) {
      const patientKey = patientsKeys.detail(variables.patientId);
      previousPatientDetail =
        queryClient.getQueryData<PatientResponse>(patientKey);
      if (previousPatientDetail) {
        const currentCount = previousPatientDetail.lateVisitCount ?? 0;
        const delta = isNowLate ? 1 : -1;
        queryClient.setQueryData<PatientResponse>(patientKey, {
          ...previousPatientDetail,
          lateVisitCount: Math.max(0, currentCount + delta)
        });
      }
    }
  }

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousPatientDetail,
    previousVisitDetail
  };
}

export async function onMutateDeleteVisit(
  queryClient: QueryClient,
  variables: { visitId: string; patientId: string }
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });
  await queryClient.cancelQueries({ queryKey: keys.detail(variables.visitId) });

  const previousVisitLists = saveVisitLists(queryClient);
  const previousDentistPatientCounts = new Map<string, number | undefined>();
  const previousVisitDetail = queryClient.getQueryData<VisitResponse>(
    keys.detail(variables.visitId)
  );

  const deletedVisit = findVisitInCachedLists(
    previousVisitLists,
    variables.visitId
  );

  updateAllVisitListFamilies(queryClient, (old) => {
    if (!old) return old;

    return {
      ...old,
      data: old.data.filter((item) => item.id !== variables.visitId)
    };
  });
  queryClient.removeQueries({ queryKey: keys.detail(variables.visitId) });

  if (deletedVisit) {
    await queryClient.cancelQueries({
      queryKey: dashboardKeys.dentistPatients(deletedVisit.dentistId)
    });
    const previousCount = optimisticallyAdjustDentistPatientCount(
      queryClient,
      deletedVisit.dentistId,
      -1
    );
    previousDentistPatientCounts.set(deletedVisit.dentistId, previousCount);
  }

  return {
    previousVisitLists,
    previousDentistPatientCounts,
    previousVisitDetail
  };
}

export async function onMutateBatchSyncVisits(
  queryClient: QueryClient
): Promise<VisitOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.all, exact: false });

  return {
    previousVisitLists: saveVisitLists(queryClient),
    previousDentistPatientCounts: new Map<string, number | undefined>()
  };
}

export function onErrorVisit(
  queryClient: QueryClient,
  patientId: string | undefined,
  visitId: string | undefined,
  context: VisitOptimisticContext | undefined
): void {
  if (!context) return;

  restoreVisitLists(queryClient, context.previousVisitLists);
  restoreDentistPatientCounts(
    queryClient,
    context.previousDentistPatientCounts
  );

  if (context.previousVisitDetail && visitId) {
    queryClient.setQueryData(keys.detail(visitId), context.previousVisitDetail);
  }

  if (context.previousPatientDetail && patientId) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousPatientDetail
    );
  }
}

export function onSettledVisit(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.lists() });

  if (visitId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
  }

  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });

  queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
  queryClient.invalidateQueries({ queryKey: patientsKeys.detail(patientId) });

  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  invalidateDentistPatients(queryClient);
}

export function onSettledSyncVisitInvoices(
  queryClient: QueryClient,
  patientId: string
): void {
  onSettledVisit(queryClient, patientId);
  queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
}

export function seedInvoiceCachesFromSyncedVisits(
  queryClient: QueryClient,
  syncedVisits: SyncVisitInvoicesResponse['data']
): void {
  const visitTreatmentsMap = new Map<
    string,
    {
      treatments: Array<{
        id: string;
        treatmentName: string;
        toothNumber: number;
        effectivePrice: string;
      }>;
      totalPrice: number;
    }
  >();

  for (const visit of syncedVisits) {
    if (visit.toothTreatments.length === 0) {
      continue;
    }
    visitTreatmentsMap.set(visit.id, {
      treatments: visit.toothTreatments.map((treatment) => ({
        id: treatment.id,
        treatmentName: treatment.treatmentName,
        toothNumber: treatment.toothNumber,
        effectivePrice: String(treatment.effectivePrice)
      })),
      totalPrice: parseNumeric(visit.totalPrice)
    });
  }

  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((invoice) => {
          const visitId = (invoice as InvoiceListItem).visitId;
          if (!visitId) return invoice;

          const visitData = visitTreatmentsMap.get(visitId);
          if (!visitData) return invoice;

          return {
            ...invoice,
            treatments: visitData.treatments,
            totalAmount: String(visitData.totalPrice),
            balance: String(
              Math.max(
                0,
                visitData.totalPrice - parseNumeric(invoice.paidAmount)
              )
            )
          };
        })
      };
    }
  );
}

function invalidateVisitDetail(
  queryClient: QueryClient,
  visitId: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
}

function invalidateToothHistory(
  queryClient: QueryClient,
  patientId: string
): void {
  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });
}

function invalidateVisitRelatedDashboard(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  invalidateDentistPatients(queryClient);
}

export function setVisitListDataFromBatchSync(
  queryClient: QueryClient,
  patientId: string,
  visits: VisitResponse[]
): void {
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey, existingData] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    if (params?.patientId !== patientId) {
      continue;
    }
    const listData: VisitListResponse = {
      data: visits,
      meta: existingData?.meta ?? {
        page: 1,
        limit: 10,
        total: visits.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false
      }
    };
    queryClient.setQueryData<VisitListResponse>(queryKey, listData);
  }
}

export function invalidateVisitDomain(
  queryClient: QueryClient,
  patientId?: string,
  visitId?: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
  if (visitId) {
    invalidateVisitDetail(queryClient, visitId);
  }
  if (patientId) {
    invalidateToothHistory(queryClient, patientId);
    queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
    queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
    queryClient.invalidateQueries({
      queryKey: patientsKeys.detail(patientId)
    });
  }
  invalidateVisitRelatedDashboard(queryClient);
}

export const invalidateVisitsAndHistory = invalidateVisitDomain;
