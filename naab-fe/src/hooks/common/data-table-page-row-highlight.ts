import { useEffect, useRef, useState } from 'react';
import type { Table } from '@tanstack/react-table';

interface UseDataTablePageRowHighlightProps<TData> {
  currentPage: number;
  getRowId?: (row: TData) => string;
  goToPage: (page: number) => void;
  highlightedRowId?: string;
  instantHighlightedRowEntry?: boolean;
  isMobileTableLayout: boolean;
  onHighlightHandled?: () => void;
  pageSize: number;
  table: Table<TData>;
}

interface UseDataTablePageRowHighlightResult {
  activeHighlightedRowId: string | undefined;
  highlightVersion: number;
  shouldSuppressHighlightedRowTransition: boolean;
}

export function useDataTablePageRowHighlight<TData>(
  props: UseDataTablePageRowHighlightProps<TData>
): UseDataTablePageRowHighlightResult {
  const handledHighlightIdRef = useRef<string | null>(null);
  const highlightEnterFrameRef = useRef<number | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);
  const [activeHighlightedRowId, setActiveHighlightedRowId] = useState<
    string | undefined
  >();
  const [
    shouldSuppressHighlightedRowTransition,
    setShouldSuppressHighlightedRowTransition
  ] = useState(false);
  const [highlightVersion, setHighlightVersion] = useState(0);

  useEffect(() => {
    if (!props.highlightedRowId || !props.getRowId) {
      if (!props.highlightedRowId) {
        handledHighlightIdRef.current = null;
      }

      return;
    }
    const allRows = props.table.getPrePaginationRowModel().rows;
    const targetIndex = allRows.findIndex(
      (row) => props.getRowId?.(row.original) === props.highlightedRowId
    );
    if (targetIndex < 0) {
      return;
    }
    if (!props.isMobileTableLayout) {
      const targetPage =
        Math.floor(targetIndex / Math.max(props.pageSize, 1)) + 1;
      if (props.currentPage !== targetPage) {
        props.goToPage(targetPage);

        return;
      }
    }
    if (handledHighlightIdRef.current === props.highlightedRowId) {
      return;
    }
    handledHighlightIdRef.current = props.highlightedRowId;
    setActiveHighlightedRowId(props.highlightedRowId);
    if (highlightEnterFrameRef.current !== null) {
      window.cancelAnimationFrame(highlightEnterFrameRef.current);
      highlightEnterFrameRef.current = null;
    }
    if (props.instantHighlightedRowEntry) {
      setShouldSuppressHighlightedRowTransition(true);
      highlightEnterFrameRef.current = window.requestAnimationFrame(() => {
        setShouldSuppressHighlightedRowTransition(false);
        highlightEnterFrameRef.current = null;
      });
    } else {
      setShouldSuppressHighlightedRowTransition(false);
    }
    setHighlightVersion((previous) => previous + 1);
    props.onHighlightHandled?.();
  }, [
    props.currentPage,
    props.getRowId,
    props.goToPage,
    props.highlightedRowId,
    props.instantHighlightedRowEntry,
    props.isMobileTableLayout,
    props.onHighlightHandled,
    props.pageSize,
    props.table
  ]);
  useEffect(() => {
    if (!activeHighlightedRowId) {
      return;
    }
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    highlightTimeoutRef.current = window.setTimeout(() => {
      setActiveHighlightedRowId((current) =>
        current === activeHighlightedRowId ? undefined : current
      );
      highlightTimeoutRef.current = null;
    }, 2200);

    return () => {
      if (highlightEnterFrameRef.current !== null) {
        window.cancelAnimationFrame(highlightEnterFrameRef.current);
        highlightEnterFrameRef.current = null;
      }
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
        highlightTimeoutRef.current = null;
      }
    };
  }, [activeHighlightedRowId, highlightVersion]);

  return {
    activeHighlightedRowId,
    highlightVersion,
    shouldSuppressHighlightedRowTransition
  };
}
