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

async function ensureVisitHistory(patientId: string) {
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

  await Promise.all([
    queryClient.ensureQueryData(
      api.visits.queryOptions.byDateRange({
        start: rangeStart.toISOString(),
        end: rangeEnd.toISOString(),
        dentistId: dentistId ?? undefined
      })
    ),
    queryClient.ensureQueryData(
      api.patients.queryOptions.dentists(patientId)
    )
  ]);
}

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: async ({ params }) => {
    const patientId = params.patientId;
    const [patientData] = await Promise.all([
      handleResourceNotFound(
        () =>
          queryClient.ensureQueryData(
            api.patients.queryOptions.detail(patientId)
          ),
        'patient'
      ),
      ensureVisitHistory(patientId)
    ]);
    return { patientData };
  },
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
