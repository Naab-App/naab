import { createFileRoute } from '@tanstack/react-router';

import { api } from '@/api';
import type { MyPermissionsResponse } from '@/api/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { PatientDetailPage } from '@/pages/_app/patient-detail';
import { patientDetailSearchSchema } from '@/schemas/routes/_app/patient-detail';
import { handleResourceNotFound } from '@/utils/common';
import { hasPermission } from '@/utils/core';

async function ensureCurrentPermissions(): Promise<MyPermissionsResponse | null> {
  const session = (await queryClient.ensureQueryData(
    api.auth.queryOptions.session()
  )) as Awaited<ReturnType<typeof api.auth.functions.getSession>>;
  const sessionData = session?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const organizationId = sessionData?.activeOrganizationId ?? null;
  const userId = session?.data?.user?.id ?? null;

  if (!organizationId || !userId) {
    return null;
  }

  return queryClient.ensureQueryData(
    api.permissions.queryOptions.my({ organizationId, userId })
  );
}

async function ensureVisitHistoryCalendarData(patientId: string) {
  const permissionsData = await ensureCurrentPermissions();
  const prefetches: Promise<unknown>[] = [
    queryClient.ensureQueryData(api.visits.queryOptions.list({ patientId })),
    queryClient.ensureQueryData(
      api.branches.queryOptions.list({
        limit: 100,
        isActive: 'true'
      })
    )
  ];

  if (hasPermission(permissionsData, PERMISSIONS.DENTISTS_READ)) {
    prefetches.push(
      queryClient.ensureQueryData(
        api.dentists.queryOptions.summary({
          page: 1,
          limit: 100
        })
      )
    );
  }

  await Promise.all(prefetches);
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
    isInvoicesTab: search.tab === 'invoices',
    isVisitHistoryTab: search.tab === 'visit-history'
  }),
  loader: async ({ params, deps }) => {
    const patientId = params.patientId;
    const prefetches: Promise<unknown>[] = [ensurePatientDentists(patientId)];

    if (deps.isVisitHistoryTab) {
      prefetches.push(ensureVisitHistoryCalendarData(patientId));
    }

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
