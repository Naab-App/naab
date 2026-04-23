import type { InfiniteData, QueryClient } from '@/lib/convex/live-state';
import { dashboardKeys } from '../dashboard/keys';
import { visitsKeys } from '../visits/keys';
import { patientsKeys } from './keys';
import type {
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse
} from '../common/api-types';

export function setPatientFromResponse(
  queryClient: QueryClient,
  id: string,
  data: PatientResponse
): void {
  queryClient.setQueryData(patientsKeys.detail(id), data);
  queryClient.setQueriesData<PatientListResponse>(
    { queryKey: patientsKeys.lists() },
    (old) => {
      if (!old) {
        return old;
      }

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === id ? (data as PatientListResponse['data'][number]) : item
        )
      };
    }
  );
  const summaryItem = {
    id: data.id,
    customId: data.customId,
    fullName: data.fullName,
    photoUrl: data.photoUrl
  };
  queryClient.setQueriesData<PatientSummaryListResponse>(
    { queryKey: patientsKeys.summaries() },
    (old) => {
      if (!old) {
        return old;
      }

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === id
            ? (summaryItem as PatientSummaryListResponse['data'][number])
            : item
        )
      };
    }
  );
  queryClient.setQueriesData<InfiniteData<PatientSummaryListResponse>>(
    { queryKey: patientsKeys.infiniteSummaries() },
    (old) => {
      if (!old?.pages?.length) {
        return old;
      }

      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          data: page.data.map((item) =>
            item.id === id
              ? (summaryItem as PatientSummaryListResponse['data'][number])
              : item
          )
        }))
      };
    }
  );
}

export function setPatientCreatedFromResponse(
  queryClient: QueryClient,
  data: PatientResponse
): void {
  queryClient.setQueryData(patientsKeys.detail(data.id), data);
  void queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
  void queryClient.invalidateQueries({
    queryKey: patientsKeys.infiniteSummaries()
  });
}

export function onSettledPatient(
  queryClient: QueryClient,
  patientId?: string
): void {
  void queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  void queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  void queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
  void queryClient.invalidateQueries({
    queryKey: patientsKeys.infiniteSummaries()
  });
  if (patientId) {
    void queryClient.invalidateQueries({
      queryKey: patientsKeys.detail(patientId)
    });
  }
}
