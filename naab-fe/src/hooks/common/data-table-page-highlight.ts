import { useEffect, useRef, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { Table } from '@tanstack/react-table';

interface DataTablePageHighlightProps<TData> {
  highlightedRowId: DataTablePageProps<TData, unknown>['highlightedRowId'];
  getRowId: DataTablePageProps<TData, unknown>['getRowId'];
  instantHighlightedRowEntry: DataTablePageProps<TData, unknown>['instantHighlightedRowEntry'];
  onHighlightHandled: DataTablePageProps<TData, unknown>['onHighlightHandled'];
  isMobile: boolean;
  pageSize: number;
  currentPage: number;
  goToPage: (page: number) => void;
  table: Table<TData>;
}

export interface DataTablePageHighlightResult {
  activeHighlightedRowId: string | undefined;
  shouldSuppressHighlightedRowTransition: boolean;
  highlightVersion: number;
}

export function useDataTablePageHighlight<TData>(
  props: DataTablePageHighlightProps<TData>
): DataTablePageHighlightResult {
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
      if (!props.highlightedRowId) handledHighlightIdRef.current = null;

      return;
    }

    const allRows = props.table.getPrePaginationRowModel().rows;
    const targetIndex = allRows.findIndex(
      (row) => props.getRowId?.(row.original) === props.highlightedRowId
    );
    if (targetIndex < 0) return;

    if (!props.isMobile) {
      const targetPage =
        Math.floor(targetIndex / Math.max(props.pageSize, 1)) + 1;
      if (props.currentPage !== targetPage) {
        props.goToPage(targetPage);

        return;
      }
    }

    if (handledHighlightIdRef.current === props.highlightedRowId) return;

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
    props.isMobile,
    props.onHighlightHandled,
    props.pageSize,
    props.table
  ]);

  useEffect(() => {
    if (!activeHighlightedRowId) return;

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
    shouldSuppressHighlightedRowTransition,
    highlightVersion
  };
}
