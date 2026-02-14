import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { PERMISSIONS } from '@/constants/core/permissions';
import { handleResourceNotFound } from '@/utils/common/handle-resource-not-found';
import { prefetchCachedAppQueries } from '@/utils/core/route-guards';

function prefetchPatientDetailQueries(
  entries: Parameters<typeof prefetchCachedAppQueries>[0]
) {
  return prefetchCachedAppQueries(entries);
}

async function ensureVisitHistoryCalendarData(patientId: string) {
  await prefetchPatientDetailQueries([
    [null, api.visits.queryOptions.list({ patientId })],
    [null, api.branches.queryOptions.list({ limit: 100, isActive: true })],
    [
      PERMISSIONS.DENTISTS_READ,
      api.dentists.queryOptions.summary({ page: 1, limit: 100 })
    ]
  ]);
}

async function ensurePatientDentists(patientId: string) {
  await prefetchPatientDetailQueries([
    [null, api.patients.queryOptions.dentists(patientId)]
  ]);
}

async function ensureTeethDiagramData(patientId: string) {
  await prefetchPatientDetailQueries([
    [null, api.visits.queryOptions.toothHistory(patientId)],
    [null, api.visits.queryOptions.list({ patientId })]
  ]);
}

async function ensureInvoicesData(patientId: string) {
  await prefetchPatientDetailQueries([
    [
      null,
      api.invoices.queryOptions.list({
        patientId,
        include: 'payments,visitDetails',
        page: 1,
        limit: 10
      })
    ]
  ]);
}

export interface PatientDetailLoaderParams {
  patientId: string;
}

export interface PatientDetailLoaderDeps {
  isTeethDiagramTab: boolean;
  isInvoicesTab: boolean;
  isVisitHistoryTab: boolean;
}

export async function loader(ctx: {
  params: PatientDetailLoaderParams;
  deps: PatientDetailLoaderDeps;
}) {
  const patientId = ctx.params.patientId;
  const prefetches: Promise<unknown>[] = [ensurePatientDentists(patientId)];

  if (ctx.deps.isVisitHistoryTab) {
    prefetches.push(ensureVisitHistoryCalendarData(patientId));
  }

  if (ctx.deps.isTeethDiagramTab) {
    prefetches.push(ensureTeethDiagramData(patientId));
  }

  if (ctx.deps.isInvoicesTab) {
    prefetches.push(ensureInvoicesData(patientId));
  }

  const [patientData] = await Promise.all([
    handleResourceNotFound(
      () =>
        queryClient.ensureQueryData(
          api.patients.queryOptions.detail(patientId)
        ),
      'patient'
    ),
    ...prefetches
  ]);

  return { patientData };
}
