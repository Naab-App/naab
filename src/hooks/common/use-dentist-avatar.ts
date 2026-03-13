import type { CSSProperties } from 'react';
import { useMemo } from 'react';
import { api } from '@/api';
import type {
  DentistListResponse,
  DentistSummaryListResponse
} from '@/api/dentists/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface DentistColorLookupOptions {
  dentistId?: string | null;
  userId?: string | null;
  color?: string | null;
  fetchWhenMissing?: boolean;
}

export interface UseDentistAvatarOptions extends DentistColorLookupOptions {
  style?: CSSProperties;
}

interface DentistColorItem {
  id: string;
  userId: string;
  color?: string | null;
}

function getDentistColorFromItems(
  items: DentistColorItem[] | undefined,
  dentistId?: string | null,
  userId?: string | null
): string | undefined {
  if (!items?.length) {
    return undefined;
  }

  const matchedDentist = items.find((dentist) => {
    if (dentistId && dentist.id === dentistId) {
      return true;
    }

    return Boolean(userId && dentist.userId === userId);
  });

  return matchedDentist?.color ?? undefined;
}

function getCachedDentistColor(
  queryClient: ReturnType<typeof useQueryClient>,
  dentistId?: string | null,
  userId?: string | null
): string | undefined {
  if (!dentistId && !userId) {
    return undefined;
  }

  const cachedSummaries =
    queryClient.getQueriesData<DentistSummaryListResponse>({
      queryKey: api.dentists.keys.summaries()
    });

  for (const [, summaryData] of cachedSummaries) {
    const color = getDentistColorFromItems(
      summaryData?.data,
      dentistId,
      userId
    );
    if (color) {
      return color;
    }
  }

  const cachedLists = queryClient.getQueriesData<DentistListResponse>({
    queryKey: api.dentists.keys.lists()
  });

  for (const [, listData] of cachedLists) {
    const color = getDentistColorFromItems(listData?.data, dentistId, userId);
    if (color) {
      return color;
    }
  }

  return undefined;
}

export function useDentistAvatar(options: UseDentistAvatarOptions) {
  const queryClient = useQueryClient();
  const inlineBackgroundColor =
    typeof options.style?.backgroundColor === 'string'
      ? options.style.backgroundColor
      : undefined;

  const cachedColor = useMemo(
    () => getCachedDentistColor(queryClient, options.dentistId, options.userId),
    [options.dentistId, options.userId, queryClient]
  );

  const shouldFetchDentistsSummary = Boolean(
    options.fetchWhenMissing &&
    !options.color &&
    !inlineBackgroundColor &&
    !cachedColor &&
    (options.dentistId || options.userId)
  );

  const dentistsSummaryQuery = useQuery({
    ...api.dentists.queryOptions.summary({ page: 1, limit: 100 }),
    enabled: shouldFetchDentistsSummary
  });

  const fetchedColor = useMemo(() => {
    return getDentistColorFromItems(
      dentistsSummaryQuery.data?.data,
      options.dentistId,
      options.userId
    );
  }, [dentistsSummaryQuery.data?.data, options.dentistId, options.userId]);

  const backgroundColor =
    inlineBackgroundColor ?? options.color ?? cachedColor ?? fetchedColor;

  const style = useMemo(() => {
    if (!backgroundColor) {
      return options.style;
    }

    return {
      ...options.style,
      backgroundColor
    } satisfies CSSProperties;
  }, [backgroundColor, options.style]);

  return {
    backgroundColor,
    style
  };
}
