import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  DentistsQueryOptions,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  PromoteMemberResponse,
  RestoreDentistResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from '@/lib/convex/api';
import { useAsyncRequest } from '@/lib/convex/async-request';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import {
  type MutationCallbacks,
  withMutationCallbacks
} from '@/lib/convex/data/mutation-callbacks';
import {
  type PromoteMemberConvexVariables,
  functions
} from '@/lib/convex/data/requests/dentists';
import { useRetainedQueryResult } from '@/lib/convex/retained-query-result';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';

const DENTISTS_SUMMARY_PAGE_LIMIT = 10;

function resolveDentistsEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetDentists: (
    params?: GetDentistsQueryParams,
    options?: DentistsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { staleWhileRevalidate, enabled } = options ?? {};
    const isEnabled = resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return {
        page: params?.page,
        limit: params?.limit,
        search: params?.search,
        specialization: params?.specialization,
        hasCommission: params?.hasCommission,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
        mustInclude: params?.mustInclude
      };
    }, [isEnabled, params]);
    const query = useConvexQuery(convexApi.dentists.list, queryArgs) as
      | Awaited<ReturnType<typeof functions.getDentists>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled: isEnabled,
      keepPrevious:
        staleWhileRevalidate === true &&
        !convexAuthedQuerySkip &&
        queryArgs !== 'skip',
      isBaseLoading: convexAuthedQuerySkip
    });

    return {
      data,
      isLoading
    };
  },

  useGetDentistsSummary: (
    params?: GetDentistsSummaryQueryParams,
    options?: DentistsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { staleWhileRevalidate, enabled } = options ?? {};
    const isEnabled = resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return {
        page: params?.page,
        limit: params?.limit,
        search: params?.search,
        mustInclude: params?.mustInclude
      };
    }, [isEnabled, params]);
    const query = useConvexQuery(convexApi.dentists.summary, queryArgs) as
      | Awaited<ReturnType<typeof functions.getDentistsSummary>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled: isEnabled,
      keepPrevious:
        staleWhileRevalidate === true &&
        !convexAuthedQuerySkip &&
        queryArgs !== 'skip',
      isBaseLoading: convexAuthedQuerySkip
    });

    return {
      data,
      isLoading
    };
  },

  useInfiniteDentistsSummary: (
    search: string,
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const limit = DENTISTS_SUMMARY_PAGE_LIMIT;
    const baseEnabled =
      (options?.enabled ?? search.length >= 3) && !convexAuthedQuerySkip;
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState<
      Awaited<ReturnType<typeof functions.getDentistsSummary>>[]
    >([]);
    const [isLoadingNextPage, setIsLoadingNextPage] = useState(false);
    const filterKey = `${search}|${limit}|${baseEnabled}`;
    const filterKeyRef = useRef(filterKey);

    useEffect(() => {
      if (filterKeyRef.current === filterKey) {
        return;
      }
      filterKeyRef.current = filterKey;
      setPage(1);
      setPages([]);
    }, [filterKey]);

    const queryArgs = useMemo(() => {
      if (!baseEnabled) {
        return 'skip' as const;
      }

      return {
        page,
        limit,
        search: search || undefined
      };
    }, [baseEnabled, limit, page, search]);

    const live = useConvexQuery(convexApi.dentists.summary, queryArgs);

    useEffect(() => {
      if (live === undefined) {
        return;
      }
      setPages((prev) => {
        const next = [...prev];
        next[page - 1] = live as Awaited<
          ReturnType<typeof functions.getDentistsSummary>
        >;

        return next;
      });
      if (isLoadingNextPage) {
        setIsLoadingNextPage(false);
      }
    }, [isLoadingNextPage, live, page]);

    const data =
      pages.length > 0
        ? {
            pages,
            pageParams: pages.map((_, i) => i + 1)
          }
        : live !== undefined
          ? {
              pages: [
                live as Awaited<ReturnType<typeof functions.getDentistsSummary>>
              ],
              pageParams: [page]
            }
          : undefined;

    const last = (
      data?.pages.length ? data.pages[data.pages.length - 1] : live
    ) as Awaited<ReturnType<typeof functions.getDentistsSummary>> | undefined;
    const hasNext = last?.meta.hasNextPage ?? false;

    const fetchNextPage = useCallback(() => {
      if (!last?.meta.hasNextPage) {
        return;
      }
      setIsLoadingNextPage(true);
      setPage((p) => p + 1);
    }, [last]);

    const isInitialLoading =
      baseEnabled && page === 1 && pages.length === 0 && live === undefined;
    const isLoading = isInitialLoading || isLoadingNextPage;

    return {
      data,
      isLoading,
      fetchNextPage,
      hasNextPage: hasNext,
      isLoadingNextPage
    };
  },

  useGetDentist: (dentistId: string, options?: DentistsQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { staleWhileRevalidate, enabled } = options ?? {};
    const isEnabled =
      !!dentistId && resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled || !dentistId) {
        return 'skip' as const;
      }

      return { dentistId };
    }, [dentistId, isEnabled]);
    const query = useConvexQuery(convexApi.dentists.get, queryArgs) as
      | Awaited<ReturnType<typeof functions.getDentist>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled: isEnabled,
      keepPrevious:
        staleWhileRevalidate === true &&
        !convexAuthedQuerySkip &&
        queryArgs !== 'skip',
      isBaseLoading: convexAuthedQuerySkip
    });

    return {
      data,
      isLoading
    };
  },

  useGetDentistSchedule: (
    dentistId: string,
    params?: GetDentistScheduleQueryParams,
    options?: DentistsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { staleWhileRevalidate, enabled } = options ?? {};
    const isEnabled =
      !!dentistId && resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled || !dentistId) {
        return 'skip' as const;
      }

      return {
        dentistId,
        startDate: params?.startDate,
        endDate: params?.endDate
      };
    }, [dentistId, isEnabled, params?.endDate, params?.startDate]);
    const query = useConvexQuery(convexApi.dentists.getSchedule, queryArgs) as
      | Awaited<ReturnType<typeof functions.getDentistSchedule>>
      | undefined;
    const { data, isLoading } = useRetainedQueryResult({
      query,
      enabled: isEnabled,
      keepPrevious:
        staleWhileRevalidate === true &&
        !convexAuthedQuerySkip &&
        queryArgs !== 'skip',
      isBaseLoading: convexAuthedQuerySkip
    });

    return {
      data,
      isLoading
    };
  },

  useCreateDentist: (
    options?: MutationCallbacks<
      CreateDentistResponse,
      CreateDentistRequest,
      void
    >
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(functions.createDentist, options)
    );
  },

  useUpdateDentist: (
    options?: MutationCallbacks<
      UpdateDentistResponse,
      { dentistId: string; body: UpdateDentistRequest },
      void
    >,
    _myDentistContext?: unknown
  ) => {
    void _myDentistContext;
    interface Variables {
      dentistId: string;
      body: UpdateDentistRequest;
    }

    return useAsyncRequest(
      withMutationCallbacks(
        ({ dentistId, body }: Variables) =>
          functions.updateDentist(dentistId, body),
        options
      )
    );
  },

  useDeleteDentist: (options?: MutationCallbacks<void, string, void>) => {
    return useAsyncRequest(
      withMutationCallbacks(async (dentistId: string) => {
        await functions.deleteDentist(dentistId);
      }, options)
    );
  },

  useRestoreDentist: (
    options?: MutationCallbacks<RestoreDentistResponse, string, void>
  ) => {
    return useAsyncRequest(
      withMutationCallbacks(
        (dentistId: string) => functions.restoreDentist(dentistId),
        options
      )
    );
  },

  useGetEligibleMembers: (options?: DentistsQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = isEnabled ? {} : 'skip';
    const query = useConvexQuery(convexApi.dentists.eligibleMembers, queryArgs);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || query === undefined);

    return {
      data: query as
        | Awaited<ReturnType<typeof functions.getEligibleMembers>>
        | undefined,
      isLoading
    };
  },

  usePromoteMember: (
    options?: MutationCallbacks<
      PromoteMemberResponse,
      PromoteMemberConvexVariables,
      void
    >
  ) => {
    return useAsyncRequest<
      PromoteMemberResponse,
      Error,
      PromoteMemberConvexVariables,
      void
    >(withMutationCallbacks(functions.promoteMember, options));
  }
};

export const dentists = hooks;
