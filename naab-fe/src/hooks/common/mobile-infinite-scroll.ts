import type { RefObject } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';

const NOOP = () => void 0;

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
  const isServerMode = isMobile && !!serverPagination;
  const listScopeKey = serverPagination?.listScopeKey ?? '';

  const [accumulatedData, setAccumulatedData] = useState<TData[]>([]);
  const [clientVisibleCount, setClientVisibleCount] = useState(pageSize);
  const lastProcessedPageRef = useRef(0);
  const loadTriggeredRef = useRef(false);
  const clientBaselineRef = useRef('');
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const latestRef = useRef({ isFetching, serverPagination, pageSize });
  latestRef.current = { isFetching, serverPagination, pageSize };

  useEffect(() => {
    if (!isMobile || isServerMode) return;
    const baseline = `${data.length}:${pageSize}`;
    if (clientBaselineRef.current !== baseline) {
      clientBaselineRef.current = baseline;
      setClientVisibleCount(pageSize);
    }
  }, [data.length, isMobile, isServerMode, pageSize]);

  useEffect(() => {
    if (!isServerMode) return;
    setAccumulatedData([]);
    lastProcessedPageRef.current = 0;
    loadTriggeredRef.current = false;
  }, [isServerMode, listScopeKey]);

  useEffect(() => {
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

  useEffect(() => {
    if (!isFetching) loadTriggeredRef.current = false;
    if (!isMobile) {
      setAccumulatedData([]);
      lastProcessedPageRef.current = 0;
    }
  }, [isFetching, isMobile]);

  const hasMoreServer =
    isServerMode &&
    (serverPagination?.hasNextPage ??
      (serverPagination?.total ?? 0) > accumulatedData.length);
  const isLoadingMore =
    isServerMode && isFetching && (serverPagination?.page ?? 1) > 1;
  const slicedClientData =
    isMobile && !isServerMode
      ? data.slice(0, Math.min(clientVisibleCount, data.length))
      : data;
  const hasMoreClient =
    isMobile && !isServerMode && data.length > slicedClientData.length;

  const triggerLoadMore = useCallback((mode: 'server' | 'client') => {
    if (loadTriggeredRef.current || latestRef.current.isFetching) return;
    loadTriggeredRef.current = true;
    if (mode === 'server') {
      const sp = latestRef.current.serverPagination;
      if (sp) sp.onPageChange(sp.page + 1);

      return;
    }
    setClientVisibleCount((n) => n + Math.max(1, latestRef.current.pageSize));
    queueMicrotask(() => {
      loadTriggeredRef.current = false;
    });
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollContainerRef.current;
    if (!isMobile || !sentinel || !root) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || latestRef.current.isFetching) return;
        if (hasMoreServer) triggerLoadMore('server');
        else if (hasMoreClient) triggerLoadMore('client');
      },
      { root, rootMargin: '200px' }
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    isMobile,
    hasMoreServer,
    hasMoreClient,
    triggerLoadMore,
    scrollContainerRef,
    accumulatedData.length,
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
    const len = accumulatedData.length;

    return {
      displayData: len > 0 ? accumulatedData : data,
      effectivePageSize: Math.max(len, pageSize),
      effectiveServerPagination: {
        page: 1,
        pageSize: Math.max(len, pageSize),
        total: serverPagination.total,
        onPageChange: NOOP,
        onPageSizeChange: NOOP
      },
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
