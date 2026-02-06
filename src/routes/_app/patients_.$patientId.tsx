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

function prefetchAppointmentHistory(patientId: string) {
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

  const params: Record<string, string | number | undefined> = {
    startDate: rangeStart.toISOString(),
    endDate: rangeEnd.toISOString(),
    limit: 100,
    page: 1
  };

  const permissionsQueries = queryClient.getQueriesData<MyPermissionsResponse>({
    queryKey: [...api.permissions.keys.all, 'my']
  });
  const permissionsData = permissionsQueries[0]?.[1];
  const dentistId = permissionsData?.dentistId ?? null;

  if (dentistId) {
    params.dentistId = dentistId;
  }

  queryClient.prefetchQuery(
    api.patients.queryOptions.appointments(patientId, params)
  );
  queryClient.prefetchQuery(
    api.patients.queryOptions.dentists(patientId)
  );
}

export const Route = createFileRoute('/_app/patients_/$patientId')({
  loader: async ({ params }) => {
    const patientId = params.patientId;
    prefetchAppointmentHistory(patientId);
    const patientData = await handleResourceNotFound(
      () =>
        queryClient.ensureQueryData(
          api.patients.queryOptions.detail(patientId)
        ),
      'patient'
    );
    return { patientData };
  },
  component: PatientDetailPage,
  validateSearch: patientDetailSearchSchema
});
