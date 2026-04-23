import type { QueryClient } from '@/lib/react-query-compat';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { dashboardKeys } from '../dashboard/keys';
import { invoicesKeys } from '../invoices/keys';
import type { InvoiceListItem, InvoiceListResponse } from '../invoices/types';
import { invalidateTreasuryQueries } from '../treasury/cache-utils';
import { keys } from './keys';
import type {
  GetVisitsQueryParams,
  SyncVisitInvoicesResponse,
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export interface UpdateVisitMutationVariables {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
}

export interface BatchSyncDentistContext {
  myDentistId: string | null;
  visitDentistId: string;
  commissionRate: number;
}

const FINISHED_VISIT_STATUSES = new Set<VisitResponse['status']>([
  'completed',
  'cancelled'
]);

function matchesVisitFilters(
  visit: VisitResponse,
  params: GetVisitsQueryParams | undefined
): boolean {
  if (!params) {
    return true;
  }

  if (params.page && params.page > 1) {
    return false;
  }

  if (params.patientId && params.patientId !== visit.patientId) {
    return false;
  }

  if (params.dentistId && params.dentistId !== visit.dentistId) {
    return false;
  }

  if (params.status && params.status !== visit.status) {
    return false;
  }

  if (params.excludeFinished && FINISHED_VISIT_STATUSES.has(visit.status)) {
    return false;
  }

  if (params.invoiceStatus && params.invoiceStatus !== visit.invoiceStatus) {
    return false;
  }

  if (params.unpaidOnly && visit.invoiceStatus === 'cancelled') {
    return false;
  }

  const scheduledAt = visit.scheduledAt;

  if (params.date) {
    if (!scheduledAt) {
      return false;
    }

    if (scheduledAt.slice(0, 10) !== params.date) {
      return false;
    }
  }

  if (params.start && params.end) {
    if (!scheduledAt) {
      return false;
    }

    const scheduledAtMs = new Date(scheduledAt).getTime();
    const startMs = new Date(params.start).getTime();
    const endMs = new Date(params.end).getTime();

    if (
      Number.isNaN(scheduledAtMs) ||
      Number.isNaN(startMs) ||
      Number.isNaN(endMs)
    ) {
      return false;
    }

    if (scheduledAtMs < startMs || scheduledAtMs > endMs) {
      return false;
    }
  }

  if (params.upcomingOnly) {
    if (!scheduledAt) {
      return false;
    }

    const scheduledAtMs = new Date(scheduledAt).getTime();
    if (Number.isNaN(scheduledAtMs) || scheduledAtMs <= Date.now()) {
      return false;
    }
  }

  return true;
}

function upsertVisitInList(
  old: VisitListResponse,
  visit: VisitResponse,
  params: GetVisitsQueryParams | undefined,
  options?: {
    replaceId?: string;
  }
): VisitListResponse {
  const candidateIds = new Set<string>(
    [visit.id, options?.replaceId].filter((id): id is string => Boolean(id))
  );
  const existingIndexes = old.data.flatMap((item, index) =>
    candidateIds.has(item.id) ? [index] : []
  );
  const hasExisting = existingIndexes.length > 0;
  const matches = matchesVisitFilters(visit, params);

  if (!matches) {
    if (!hasExisting) {
      return old;
    }

    return {
      ...old,
      data: old.data.filter((item) => !candidateIds.has(item.id))
    };
  }

  if (!hasExisting) {
    return {
      ...old,
      data: [visit, ...old.data]
    };
  }

  const insertionIndex = existingIndexes[0] ?? 0;
  const nextData = old.data.filter((item) => !candidateIds.has(item.id));
  nextData.splice(Math.min(insertionIndex, nextData.length), 0, visit);

  return {
    ...old,
    data: nextData
  };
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

export function setVisitFromResponse(
  queryClient: QueryClient,
  visitId: string,
  data: VisitResponse
): void {
  queryClient.setQueryData<VisitResponse>(keys.detail(visitId), data);
  updateAllVisitListFamilies(queryClient, (old) => {
    if (!old) return old;

    return {
      ...old,
      data: old.data.map((visit) => (visit.id === visitId ? data : visit))
    };
  });
}

export function setVisitCreatedFromResponse(
  queryClient: QueryClient,
  data: VisitResponse,
  _patientId: string
): void {
  queryClient.setQueryData<VisitResponse>(keys.detail(data.id), data);
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  for (const [queryKey] of listQueries) {
    const params = (queryKey as readonly unknown[])[2] as
      | GetVisitsQueryParams
      | undefined;
    queryClient.setQueryData<VisitListResponse>(queryKey, (old) => {
      if (!old) {
        return old;
      }

      return upsertVisitInList(old, data, params);
    });
  }
}

export function onSettledVisit(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string,
  _error?: Error | null,
  _forceInvalidate?: boolean,
  _skipVisitListsInvalidateOnSuccess?: boolean
): void {
  const invalidateVisitLists =
    Boolean(_error) ||
    Boolean(_forceInvalidate) ||
    !_skipVisitListsInvalidateOnSuccess;

  const isLightDeleteSettled =
    _skipVisitListsInvalidateOnSuccess === true && !_error && !_forceInvalidate;

  const broadSideRefetchType = isLightDeleteSettled ? 'inactive' : 'active';

  if (invalidateVisitLists) {
    queryClient.invalidateQueries({ queryKey: keys.lists() });
  }

  if (visitId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
  }

  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });
  queryClient.invalidateQueries({
    queryKey: keys.punctualityByPatient(patientId)
  });

  queryClient.invalidateQueries({
    queryKey: dashboardKeys.stats(),
    refetchType: broadSideRefetchType
  });
  queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments(),
    refetchType: broadSideRefetchType
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats'],
    refetchType: broadSideRefetchType
  });
}

export function onSettledSyncVisitInvoices(
  queryClient: QueryClient,
  patientId: string
): void {
  onSettledVisit(queryClient, patientId, undefined, undefined, true);
  invalidateSalesRelatedStats(queryClient);
  invalidateTreasuryQueries(queryClient);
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
  queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
  if (visitId) {
    invalidateVisitDetail(queryClient, visitId);
  }
  if (patientId) {
    invalidateToothHistory(queryClient, patientId);
  }
  invalidateVisitRelatedDashboard(queryClient);
}

export const invalidateVisitsAndHistory = invalidateVisitDomain;
