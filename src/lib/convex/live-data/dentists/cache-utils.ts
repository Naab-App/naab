import type { InfiniteData, QueryClient } from '@/lib/convex/live-state';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
import { dentistsKeys } from './keys';
import type {
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse
} from '../common/api-types';

export function setDentistFromResponse(
  queryClient: QueryClient,
  id: string,
  data: DentistResponse
): void {
  queryClient.setQueryData(dentistsKeys.detail(id), data);
  queryClient.setQueriesData<DentistListResponse>(
    { queryKey: dentistsKeys.lists() },
    (old) => {
      if (!old) {
        return old;
      }

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === id ? (data as DentistListResponse['data'][number]) : item
        )
      };
    }
  );
  const summaryItem = {
    id: data.id,
    memberId: data.memberId,
    userId: data.userId,
    specialization: data.specialization ?? null,
    color: data.color,
    user: {
      id: data.user.id,
      name: data.user.name,
      image: data.user.image ?? null
    }
  };
  queryClient.setQueriesData<DentistSummaryListResponse>(
    { queryKey: dentistsKeys.summaries() },
    (old) => {
      if (!old) {
        return old;
      }

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === id
            ? (summaryItem as DentistSummaryListResponse['data'][number])
            : item
        )
      };
    }
  );
  queryClient.setQueriesData<InfiniteData<DentistSummaryListResponse>>(
    { queryKey: dentistsKeys.infiniteSummaries() },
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
              ? (summaryItem as DentistSummaryListResponse['data'][number])
              : item
          )
        }))
      };
    }
  );
}

export function setDentistCreatedFromResponse(
  queryClient: QueryClient,
  data: DentistResponse
): void {
  queryClient.setQueryData(dentistsKeys.detail(data.id), data);
  void queryClient.invalidateQueries({ queryKey: dentistsKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: dentistsKeys.summaries() });
  void queryClient.invalidateQueries({
    queryKey: dentistsKeys.infiniteSummaries()
  });
}

export function onSettledDentist(queryClient: QueryClient, id?: string): void {
  void queryClient.invalidateQueries({ queryKey: dentistsKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: dentistsKeys.summaries() });
  void queryClient.invalidateQueries({
    queryKey: dentistsKeys.infiniteSummaries()
  });
  if (id) {
    void queryClient.invalidateQueries({ queryKey: dentistsKeys.detail(id) });
  }
  void queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
}

export function invalidateDentistTreasurySummary(
  queryClient: QueryClient
): void {
  void queryClient.invalidateQueries({
    queryKey: [...treasuryKeys.all, 'summary']
  });
}
