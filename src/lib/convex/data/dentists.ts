import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  functions,
  type PromoteMemberConvexVariables
} from '@/lib/convex/data/requests/dentists';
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
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentists>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getDentists>> | undefined
    >(undefined);
    const { placeholderData, enabled, ...restOptions } = options ?? {};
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
    const query = useConvexQuery(convexApi.dentists.list, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getDentists>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getDentists>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getDentists(params)
      }),
      ...restOptions
    };
  },

  useGetDentistsSummary: (
    params?: GetDentistsSummaryQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentistsSummary>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getDentistsSummary>> | undefined
    >(undefined);
    const { placeholderData, enabled, ...restOptions } = options ?? {};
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
    const query = useConvexQuery(convexApi.dentists.summary, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getDentistsSummary>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getDentistsSummary>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getDentistsSummary(params)
      }),
      ...restOptions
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
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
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
      if (isFetchingNextPage) {
        setIsFetchingNextPage(false);
      }
    }, [isFetchingNextPage, live, page]);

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

    const last =
      (data?.pages.length ? data.pages[data.pages.length - 1] : live) as
        | Awaited<ReturnType<typeof functions.getDentistsSummary>>
        | undefined;
    const hasNext = last?.meta.hasNextPage ?? false;

    const fetchNextPage = useCallback(() => {
      if (!last?.meta.hasNextPage) {
        return;
      }
      setIsFetchingNextPage(true);
      setPage((p) => p + 1);
    }, [last]);

    const isLoading =
      baseEnabled &&
      page === 1 &&
      pages.length === 0 &&
      live === undefined;
    const isFetching = isLoading || isFetchingNextPage;

    return {
      data,
      error: null,
      isError: false,
      isLoading,
      isFetching,
      isPending: isLoading,
      fetchNextPage,
      hasNextPage: hasNext,
      isFetchingNextPage,
      refetch: async () => ({
        data: await functions.getDentistsSummary({
          page: 1,
          limit,
          search: search || undefined
        })
      })
    };
  },

  useGetDentist: (
    dentistId: string,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentist>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getDentist>> | undefined
    >(undefined);
    const { placeholderData, enabled, ...restOptions } = options ?? {};
    const isEnabled =
      !!dentistId && resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled || !dentistId) {
        return 'skip' as const;
      }

      return { dentistId };
    }, [dentistId, isEnabled]);
    const query = useConvexQuery(convexApi.dentists.get, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getDentist>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getDentist>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getDentist(dentistId)
      }),
      ...restOptions
    };
  },

  useGetDentistSchedule: (
    dentistId: string,
    params?: GetDentistScheduleQueryParams,
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getDentistSchedule>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getDentistSchedule>> | undefined
    >(undefined);
    const { placeholderData, enabled, ...restOptions } = options ?? {};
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
    const query = useConvexQuery(convexApi.dentists.getSchedule, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getDentistSchedule>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getDentistSchedule>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getDentistSchedule(dentistId, params)
      }),
      ...restOptions
    };
  },

  useCreateDentist: (
    options?: MutationCallbacks<
      CreateDentistResponse,
      CreateDentistRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['dentists', 'create'] as const,
      mutationFn: functions.createDentist,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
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

    return useMutation({
      mutationKey: ['dentists', 'update'] as const,
      mutationFn: ({ dentistId, body }: Variables) =>
        functions.updateDentist(dentistId, body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useDeleteDentist: (options?: MutationCallbacks<void, string, void>) => {
    return useMutation({
      mutationKey: ['dentists', 'delete'] as const,
      mutationFn: async (dentistId: string) => {
        await functions.deleteDentist(dentistId);
      },
      onError: (error, dentistId) => {
        options?.onError?.(error, dentistId, undefined);
      },
      onSettled: (data, error, dentistId) => {
        options?.onSettled?.(data, error, dentistId, undefined);
      },
      onSuccess: (data, dentistId) => {
        options?.onSuccess?.(data, dentistId, undefined);
      }
    });
  },

  useRestoreDentist: (
    options?: MutationCallbacks<RestoreDentistResponse, string, void>
  ) => {
    return useMutation({
      mutationKey: ['dentists', 'restore'] as const,
      mutationFn: (dentistId: string) => functions.restoreDentist(dentistId),
      onError: (error, dentistId) => {
        options?.onError?.(error, dentistId, undefined);
      },
      onSettled: (data, error, dentistId) => {
        options?.onSettled?.(data, error, dentistId, undefined);
      },
      onSuccess: (data, dentistId) => {
        options?.onSuccess?.(data, dentistId, undefined);
      }
    });
  },

  useGetEligibleMembers: (
    options?: DentistsQueryOptions<
      Awaited<ReturnType<typeof functions.getEligibleMembers>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...restOptions } = options ?? {};
    const isEnabled = resolveDentistsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = isEnabled ? {} : 'skip';
    const query = useConvexQuery(convexApi.dentists.eligibleMembers, queryArgs);
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || query === undefined);

    return {
      data: query as
        | Awaited<ReturnType<typeof functions.getEligibleMembers>>
        | undefined,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getEligibleMembers()
      }),
      ...restOptions
    };
  },

  usePromoteMember: (
    options?: MutationCallbacks<
      PromoteMemberResponse,
      PromoteMemberConvexVariables,
      void
    >
  ) => {
    return useMutation<
      PromoteMemberResponse,
      Error,
      PromoteMemberConvexVariables,
      void
    >({
      mutationKey: ['dentists', 'promote'] as const,
      mutationFn: functions.promoteMember,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  }
};

export const dentists = hooks;
