import type { RefObject } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';

const INERT_SERVER_PAGINATION = {
  onPageChange: () => undefined,
  onPageSizeChange: () => undefined
} as const;

interface MobileInfiniteScrollPropsHook<TData> {
  data: TData[];
  isMobile: boolean;
  isFetching: boolean;
  pageSize: number;
  serverPagination?: ServerPaginationConfig;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}

interface MobileInfiniteScrollResultHook<TData> {
  displayData: TData[];
  effectivePageSize: number;
  effectiveServerPagination: ServerPaginationConfig | undefined;
  sentinelRef: RefObject<HTMLDivElement | null>;
  isLoadingMore: boolean;
  hasMore: boolean;
}

export function useMobileInfiniteScroll<TData>(
  props: MobileInfiniteScrollPropsHook<TData>
): MobileInfiniteScrollResultHook<TData> {
  const {
    data,
    isMobile,
    isFetching,
    pageSize,
    serverPagination,
    scrollContainerRef
  } = props;
  const isServerMode = isMobile && Boolean(serverPagination);
  const listScopeKey = serverPagination?.listScopeKey ?? '';

  const [accumulatedData, setAccumulatedData] = useState<TData[]>([]);
  const [clientVisibleCount, setClientVisibleCount] = useState(pageSize);
  const lastProcessedPageRef = useRef(0);
  const loadTriggeredRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const latestRef = useRef({
    isFetching,
    serverPagination,
    pageSize,
    hasMoreServer: false,
    hasMoreClient: false
  });

  useEffect(() => {
    if (!isMobile || isServerMode) return;
    setClientVisibleCount(pageSize);
  }, [data.length, isMobile, isServerMode, pageSize]);

  useEffect(() => {
    if (!isServerMode) {
      if (!isMobile) {
        setAccumulatedData([]);
        lastProcessedPageRef.current = 0;
      }
      return;
    }
    setAccumulatedData([]);
    lastProcessedPageRef.current = 0;
    loadTriggeredRef.current = false;
  }, [isServerMode, isMobile, listScopeKey]);

  useEffect(() => {
    if (!isFetching) loadTriggeredRef.current = false;
    if (!isServerMode || !serverPagination || isFetching) return;
    const page = serverPagination.page;
    if (page === 1) {
      setAccumulatedData([...data]);
      lastProcessedPageRef.current = data.length > 0 ? 1 : 0;
    } else if (data.length > 0 && page > lastProcessedPageRef.current) {
      setAccumulatedData((prev) => [...prev, ...data]);
      lastProcessedPageRef.current = page;
    }
  }, [isServerMode, serverPagination, isFetching, data]);

  const hasMoreServer =
    isServerMode &&
    (serverPagination?.hasNextPage ??
      (serverPagination?.total ?? 0) > accumulatedData.length);
  const isLoadingMore =
    isServerMode && isFetching && (serverPagination?.page ?? 1) > 1;
  const displayDataClient =
    isMobile && !isServerMode
      ? data.slice(0, Math.min(clientVisibleCount, data.length))
      : data;
  const hasMoreClient =
    isMobile && !isServerMode && data.length > displayDataClient.length;

  latestRef.current = {
    isFetching,
    serverPagination,
    pageSize,
    hasMoreServer,
    hasMoreClient
  };

  const triggerLoadMore = useCallback((mode: 'server' | 'client') => {
    const latest = latestRef.current;
    if (loadTriggeredRef.current || latest.isFetching) return;
    loadTriggeredRef.current = true;
    if (mode === 'server') {
      const sp = latest.serverPagination;
      if (sp) sp.onPageChange(sp.page + 1);
      return;
    }
    setClientVisibleCount((n) => n + Math.max(1, latest.pageSize));
    queueMicrotask(() => {
      loadTriggeredRef.current = false;
    });
  }, []);

  useEffect(() => {
    if (!isMobile) return;
    const sentinel = sentinelRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || !root) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        const latest = latestRef.current;
        if (latest.isFetching) return;
        if (latest.hasMoreServer) triggerLoadMore('server');
        else if (latest.hasMoreClient) triggerLoadMore('client');
      },
      { root, rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isMobile, triggerLoadMore, scrollContainerRef]);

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
    const len = accumulatedData.length;
    return {
      displayData: len > 0 ? accumulatedData : data,
      effectivePageSize: Math.max(len, pageSize),
      effectiveServerPagination: {
        page: 1,
        pageSize: Math.max(len, pageSize),
        total: serverPagination.total,
        ...INERT_SERVER_PAGINATION
      },
      sentinelRef,
      isLoadingMore,
      hasMore: hasMoreServer
    };
  }
  const visible = displayDataClient.length;
  return {
    displayData: displayDataClient,
    effectivePageSize: Math.max(visible, pageSize),
    effectiveServerPagination: undefined,
    sentinelRef,
    isLoadingMore: false,
    hasMore: hasMoreClient
  };
}
