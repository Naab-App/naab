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

  const [clientVisibleCount, setClientVisibleCount] = useState(pageSize);
  const clientBaselineRef = useRef<string>('');

  const isFetchingRef = useRef(isFetching);
  isFetchingRef.current = isFetching;

  const serverPaginationRef = useRef(serverPagination);
  serverPaginationRef.current = serverPagination;

  const pageSizeRef = useRef(pageSize);
  pageSizeRef.current = pageSize;

  useEffect(() => {
    if (!isMobile || isServerMode) {
      return;
    }

    const baseline = `${data.length}:${pageSize}`;
    if (clientBaselineRef.current !== baseline) {
      clientBaselineRef.current = baseline;
      setClientVisibleCount(pageSize);
    }
  }, [data.length, isMobile, isServerMode, pageSize]);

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
  const hasMoreServer = isServerMode && serverTotal > accumulatedData.length;
  const isLoadingMore =
    isServerMode && isFetching && (serverPagination?.page ?? 1) > 1;

  const triggerLoadMoreServer = useCallback(() => {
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

  const triggerLoadMoreClient = useCallback(() => {
    if (loadTriggeredRef.current || isFetchingRef.current) {
      return;
    }
    loadTriggeredRef.current = true;
    const step = Math.max(1, pageSizeRef.current);
    setClientVisibleCount((current) => {
      const next = current + step;

      return next;
    });
    queueMicrotask(() => {
      loadTriggeredRef.current = false;
    });
  }, []);

  const accumulatedLength = accumulatedData.length;

  const slicedClientData =
    isMobile && !isServerMode
      ? data.slice(0, Math.min(clientVisibleCount, data.length))
      : data;

  const hasMoreClient =
    isMobile && !isServerMode && data.length > slicedClientData.length;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollContainer = scrollContainerRef.current;
    if (!isMobile || !sentinel || !scrollContainer) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }
        if (entry.isIntersecting && !isFetchingRef.current) {
          if (hasMoreServer) {
            triggerLoadMoreServer();
          } else if (hasMoreClient) {
            triggerLoadMoreClient();
          }
        }
      },
      { root: scrollContainer, rootMargin: '200px' }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    isMobile,
    hasMoreServer,
    hasMoreClient,
    triggerLoadMoreServer,
    triggerLoadMoreClient,
    scrollContainerRef,
    accumulatedLength,
    clientVisibleCount,
    data.length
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
      hasMore: hasMoreServer
    };
  }

  const visible = slicedClientData.length;

  return {
    displayData: slicedClientData,
    effectivePageSize: Math.max(visible, pageSize),
    effectiveServerPagination: undefined,
    sentinelRef,
    isLoadingMore: false,
    hasMore: hasMoreClient
  };
}
