import type { RefObject } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';

interface UseMobileInfiniteScrollOptions<TData> {
  data: TData[];
  isMobile: boolean;
  isFetching: boolean;
  pageSize: number;
  serverPagination?: ServerPaginationConfig;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}

interface UseMobileInfiniteScrollReturn<TData> {
  displayData: TData[];
  effectivePageSize: number;
  effectiveServerPagination: ServerPaginationConfig | undefined;
  sentinelRef: RefObject<HTMLDivElement | null>;
  isLoadingMore: boolean;
  hasMore: boolean;
}

export const MOBILE_CLIENT_PAGE_SIZE = 99999;

export function useMobileInfiniteScroll<TData>(
  options: UseMobileInfiniteScrollOptions<TData>
): UseMobileInfiniteScrollReturn<TData> {
  const {
    data,
    isMobile,
    isFetching,
    pageSize,
    serverPagination,
    scrollContainerRef
  } = options;

  const isServerMode = isMobile && !!serverPagination;

  const [accumulatedData, setAccumulatedData] = useState<TData[]>([]);
  const lastProcessedPageRef = useRef(0);
  const loadTriggeredRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const isFetchingRef = useRef(isFetching);
  isFetchingRef.current = isFetching;

  const serverPaginationRef = useRef(serverPagination);
  serverPaginationRef.current = serverPagination;

  useEffect(() => {
    if (!isServerMode || !serverPagination || isFetching) {
      return;
    }

    const currentPage = serverPagination.page;

    if (currentPage === 1) {
      setAccumulatedData([...data]);
      lastProcessedPageRef.current = data.length > 0 ? 1 : 0;
    } else if (data.length > 0 && currentPage > lastProcessedPageRef.current) {
      setAccumulatedData((prev) => [...prev, ...data]);
      lastProcessedPageRef.current = currentPage;
    }
  }, [isServerMode, serverPagination, isFetching, data]);

  useEffect(() => {
    if (!isFetching) {
      loadTriggeredRef.current = false;
    }
  }, [isFetching]);

  useEffect(() => {
    if (!isMobile) {
      setAccumulatedData([]);
      lastProcessedPageRef.current = 0;
    }
  }, [isMobile]);

  const serverTotal = serverPagination?.total ?? 0;
  const hasMore = isServerMode && serverTotal > accumulatedData.length;
  const isLoadingMore =
    isServerMode && isFetching && (serverPagination?.page ?? 1) > 1;

  const triggerLoadMore = useCallback(() => {
    if (loadTriggeredRef.current || isFetchingRef.current) {
      return;
    }
    const sp = serverPaginationRef.current;
    if (!sp) {
      return;
    }
    loadTriggeredRef.current = true;
    sp.onPageChange(sp.page + 1);
  }, []);

  const accumulatedLength = accumulatedData.length;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollContainer = scrollContainerRef.current;
    if (!isMobile || !sentinel || !scrollContainer || !hasMore) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }
        if (entry.isIntersecting && !isFetchingRef.current) {
          triggerLoadMore();
        }
      },
      { root: scrollContainer, rootMargin: '200px' }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    isMobile,
    hasMore,
    triggerLoadMore,
    scrollContainerRef,
    accumulatedLength
  ]);

  if (!isMobile) {
    return {
      displayData: data,
      effectivePageSize: pageSize,
      effectiveServerPagination: serverPagination,
      sentinelRef,
      isLoadingMore: false,
      hasMore: false
    };
  }

  if (isServerMode && serverPagination) {
    const mobileServerPagination: ServerPaginationConfig = {
      page: 1,
      pageSize: Math.max(accumulatedData.length, pageSize),
      total: serverPagination.total,
      onPageChange: () => void 0,
      onPageSizeChange: () => void 0
    };

    return {
      displayData: accumulatedData.length > 0 ? accumulatedData : data,
      effectivePageSize: Math.max(accumulatedData.length, pageSize),
      effectiveServerPagination: mobileServerPagination,
      sentinelRef,
      isLoadingMore,
      hasMore
    };
  }

  return {
    displayData: data,
    effectivePageSize: MOBILE_CLIENT_PAGE_SIZE,
    effectiveServerPagination: undefined,
    sentinelRef,
    isLoadingMore: false,
    hasMore: false
  };
}
