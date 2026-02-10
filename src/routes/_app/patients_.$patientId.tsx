import { createFileRoute } from '@tanstack/react-router';
import { endOfMonth, startOfMonth } from 'date-fns';

import { api } from '@/api';
import type { MyPermissionsResponse } from '@/api/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { handleResourceNotFound } from '@/utils/common';
import {
  getRangeEndDate,
  getRangeStartDate
} from '@/utils/common/big-calendar';

async function ensureVisitHistory() {
  const { view, rangeDays } = useUserPreferencesStore.getState().calendar;
  const now = new Date();

  let rangeStart: Date;
  let rangeEnd: Date;

  if (view === 'month') {
    rangeStart = startOfMonth(now);
    rangeEnd = endOfMonth(now);
  } else {
    rangeStart = getRangeStartDate(now, rangeDays);
    rangeEnd = getRangeEndDate(rangeStart, rangeDays);
  }

  const permissionsQueries = queryClient.getQueriesData<MyPermissionsResponse>({
    queryKey: [...api.permissions.keys.all, 'my']
  });
  const permissionsData = permissionsQueries[0]?.[1];
  const dentistId = permissionsData?.dentistId ?? null;

  await queryClient.ensureQueryData(
    api.visits.queryOptions.byDateRange({
      start: rangeStart.toISOString(),
      end: rangeEnd.toISOString(),
      dentistId: dentistId ?? undefined
    })
  );
}

async function ensurePatientDentists(patientId: string) {
  await queryClient.ensureQueryData(
    api.patients.queryOptions.dentists(patientId)
  );
}

async function ensureTeethDiagramData(patientId: string) {
  await Promise.all([
    queryClient.ensureQueryData(
      api.visits.queryOptions.toothHistory(patientId)
    ),
    queryClient.ensureQueryData(api.visits.queryOptions.list({ patientId }))
  ]);
}

async function ensureInvoicesData(patientId: string) {
  await queryClient.ensureQueryData(
    api.invoices.queryOptions.list({
      patientId,
      include: 'payments,visitDetails',
      page: 1,
      limit: 10
    })
  );
}

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loaderDeps: ({ search }) => ({
    isTeethDiagramTab: search.tab === 'teeth-diagram',
    isInvoicesTab: search.tab === 'invoices'
  }),
  loader: async ({ params, deps }) => {
    const patientId = params.patientId;
    const prefetches: Promise<unknown>[] = [
      ensureVisitHistory(),
      ensurePatientDentists(patientId)
    ];

    if (deps.isTeethDiagramTab) {
      prefetches.push(ensureTeethDiagramData(patientId));
    }

    if (deps.isInvoicesTab) {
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
  },
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
