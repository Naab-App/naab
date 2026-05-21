import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildTablePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useDebouncer } from '@tanstack/react-pacer';
import type { ColumnDef } from '@tanstack/react-table';
import { useLiveUserPreferences } from '@/hooks/core/user-preferences-sync';
import type { TablePreferences } from '@/stores/user-preferences';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEBOUNCE_DELAY = 600;

interface ColumnInfo {
  id: string;
  header: string;
}

interface ColumnSettingsPropsHook<TData> {
  tableId: string;
  columns: ColumnDef<TData, unknown>[];
}

export interface ColumnSettingsResultHook {
  columns: ColumnInfo[];
  columnOrder: string[];
  totalCount: number;
  isDefaultLayout: boolean;
  isLoading: boolean;
  isSaving: boolean;
  reorderColumns: (activeId: string, overId: string) => void;
  resetToDefaults: () => void;
}

function getColumnHeader<TData>(column: ColumnDef<TData, unknown>): string {
  return typeof column.header === 'string'
    ? column.header
    : getTableColumnIdOrEmpty(column);
}

function isUtilityColumn(columnId: string, columnHeader: string): boolean {
  return (
    columnId === '' || columnId === 'actions' || columnHeader.trim() === ''
  );
}

function buildDefaultColumns<TData>(
  rawColumns: ColumnDef<TData, unknown>[]
): ColumnInfo[] {
  return rawColumns
    .map((col) => ({
      id: getTableColumnIdOrEmpty(col),
      header: getColumnHeader(col)
    }))
    .filter((col) => !isUtilityColumn(col.id, col.header));
}

function mergeWithSavedPreferences(
  defaults: ColumnInfo[],
  savedPreferences: TablePreferences,
  tableId: string
): ColumnInfo[] {
  const savedOrder = savedPreferences[tableId]?.columnOrder;
  if (!savedOrder?.length) {
    return defaults;
  }

  const defaultMap = new Map(defaults.map((col) => [col.id, col]));
  const ordered = savedOrder
    .map((saved) => defaultMap.get(saved.columnId))
    .filter((col): col is ColumnInfo => col !== undefined);
  const savedIds = new Set(savedOrder.map((saved) => saved.columnId));

  return [...ordered, ...defaults.filter((col) => !savedIds.has(col.id))];
}

function areColumnLayoutsEqual(
  left: ColumnInfo[],
  right: ColumnInfo[]
): boolean {
  return (
    left.length === right.length &&
    left.every((col, index) => col.id === right[index]?.id)
  );
}

export function useColumnSettings<TData>(
  props: ColumnSettingsPropsHook<TData>
): ColumnSettingsResultHook {
  const { tableId, columns: rawColumns } = props;
  const { preferences, isLoading: isPreferencesLoading } =
    useLiveUserPreferences();
  const tablePreferences = preferences?.tablePreferences ?? {};

  const defaultColumns = useMemo(
    () => buildDefaultColumns(rawColumns),
    [rawColumns]
  );

  const [localColumns, setLocalColumns] = useState<ColumnInfo[]>(() =>
    mergeWithSavedPreferences(defaultColumns, tablePreferences, tableId)
  );
  const [isSaving, setIsSaving] = useState(false);

  const persistDebouncer = useDebouncer(
    (newColumns: ColumnInfo[]) => {
      scheduleUserPreferencesUpdate(
        buildTablePreferencesUpdate({
          ...tablePreferences,
          [tableId]: {
            columnOrder: newColumns.map((col) => ({ columnId: col.id }))
          }
        }),
        0
      );
      setIsSaving(false);
    },
    { wait: DEBOUNCE_DELAY },
    () => null
  );

  useEffect(() => {
    const merged = mergeWithSavedPreferences(
      defaultColumns,
      tablePreferences,
      tableId
    );
    setLocalColumns((prev) =>
      areColumnLayoutsEqual(prev, merged) ? prev : merged
    );
  }, [defaultColumns, tableId, tablePreferences]);

  const persistToConvex = useCallback(
    (newColumns: ColumnInfo[]) => {
      setIsSaving(true);
      persistDebouncer.maybeExecute(newColumns);
    },
    [persistDebouncer]
  );

  const commitColumns = useCallback(
    (updater: (columns: ColumnInfo[]) => ColumnInfo[]) => {
      setLocalColumns((prev) => {
        const next = updater(prev);
        if (areColumnLayoutsEqual(prev, next)) {
          return prev;
        }
        persistToConvex(next);

        return next;
      });
    },
    [persistToConvex]
  );

  const reorderColumns = useCallback(
    (activeId: string, overId: string) => {
      commitColumns((prev) => {
        const oldIndex = prev.findIndex((col) => col.id === activeId);
        const newIndex = prev.findIndex((col) => col.id === overId);
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return prev;
        }

        const next = [...prev];
        const [removed] = next.splice(oldIndex, 1);
        if (removed) {
          next.splice(newIndex, 0, removed);
        }

        return next;
      });
    },
    [commitColumns]
  );

  const resetToDefaults = useCallback(
    () => commitColumns(() => defaultColumns),
    [commitColumns, defaultColumns]
  );

  const columnOrder = useMemo(
    () => localColumns.map((col) => col.id),
    [localColumns]
  );
  const isDefaultLayout = useMemo(
    () => areColumnLayoutsEqual(localColumns, defaultColumns),
    [localColumns, defaultColumns]
  );

  return {
    columns: localColumns,
    columnOrder,
    totalCount: localColumns.length,
    isDefaultLayout,
    isLoading: isPreferencesLoading,
    isSaving,
    reorderColumns,
    resetToDefaults
  };
}
