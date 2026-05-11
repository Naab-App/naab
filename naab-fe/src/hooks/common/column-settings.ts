import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildTablePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useDebouncer } from '@tanstack/react-pacer';
import type { ColumnDef, VisibilityState } from '@tanstack/react-table';
import { useLiveUserPreferences } from '@/hooks/core/user-preferences-sync';
import type { TablePreferences } from '@/stores/user-preferences';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEBOUNCE_DELAY = 600;

interface ColumnInfo {
  id: string;
  header: string;
  visible: boolean;
}

interface ColumnSettingsPropsHook<TData> {
  tableId: string;
  columns: ColumnDef<TData, unknown>[];
}

export interface ColumnSettingsResultHook {
  columns: ColumnInfo[];
  columnOrder: string[];
  columnVisibility: VisibilityState;
  totalCount: number;
  isDefaultLayout: boolean;
  isLoading: boolean;
  isSaving: boolean;
  reorderColumns: (activeId: string, overId: string) => void;
  resetToDefaults: () => void;
}

export type UseColumnSettingsReturn = ColumnSettingsResultHook;

function getColumnHeader<TData>(column: ColumnDef<TData, unknown>): string {
  if (typeof column.header === 'string') {
    return column.header;
  }

  return getTableColumnIdOrEmpty(column);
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
      header: getColumnHeader(col),
      visible: true
    }))
    .filter((col) => !isUtilityColumn(col.id, col.header));
}

function mergeWithSavedPreferences(
  defaults: ColumnInfo[],
  savedPreferences: TablePreferences,
  tableId: string
): ColumnInfo[] {
  const savedTable = savedPreferences[tableId];
  if (!savedTable?.columnOrder?.length) {
    return defaults;
  }

  const savedOrder = savedTable.columnOrder;
  const savedMap = new Map(savedOrder.map((col) => [col.columnId, col]));
  const defaultMap = new Map(defaults.map((col) => [col.id, col]));
  const orderedColumns: ColumnInfo[] = [];

  for (const saved of savedOrder) {
    const defaultCol = defaultMap.get(saved.columnId);
    if (defaultCol) {
      orderedColumns.push({
        ...defaultCol,
        visible: true
      });
    }
  }

  for (const defaultCol of defaults) {
    if (!savedMap.has(defaultCol.id)) {
      orderedColumns.push(defaultCol);
    }
  }

  return orderedColumns;
}

function areColumnLayoutsEqual(
  left: ColumnInfo[],
  right: ColumnInfo[]
): boolean {
  if (left.length !== right.length) {
    return false;
  }

  for (let i = 0; i < left.length; i += 1) {
    const leftColumn = left[i];
    const rightColumn = right[i];

    if (
      leftColumn?.id !== rightColumn?.id ||
      leftColumn?.visible !== rightColumn?.visible
    ) {
      return false;
    }
  }

  return true;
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
  const localColumnsRef = useRef<ColumnInfo[]>([]);
  const persistDebouncer = useDebouncer(
    (newColumns: ColumnInfo[]) => {
      const updatedTablePreferences: TablePreferences = {
        ...tablePreferences,
        [tableId]: {
          columnOrder: newColumns.map((col) => ({
            columnId: col.id,
            visible: true
          }))
        }
      };

      scheduleUserPreferencesUpdate(
        buildTablePreferencesUpdate(updatedTablePreferences),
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

  useEffect(() => {
    localColumnsRef.current = localColumns;
  }, [localColumns]);

  const persistToConvex = useCallback(
    (newColumns: ColumnInfo[]) => {
      setIsSaving(true);
      persistDebouncer.maybeExecute(newColumns);
    },
    [persistDebouncer]
  );
  const commitColumns = useCallback(
    (updater: (columns: ColumnInfo[]) => ColumnInfo[]) => {
      setLocalColumns((previousColumns) => {
        const nextColumns = updater(previousColumns);
        if (areColumnLayoutsEqual(previousColumns, nextColumns)) {
          return previousColumns;
        }

        persistToConvex(nextColumns);

        return nextColumns;
      });
    },
    [persistToConvex]
  );

  const reorderColumns = useCallback(
    (activeId: string, overId: string) => {
      commitColumns((previousColumns) => {
        const oldIndex = previousColumns.findIndex(
          (col) => col.id === activeId
        );
        const newIndex = previousColumns.findIndex((col) => col.id === overId);

        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return previousColumns;
        }

        const newColumns = [...previousColumns];
        const [removed] = newColumns.splice(oldIndex, 1);
        if (removed) {
          newColumns.splice(newIndex, 0, removed);
        }

        return newColumns;
      });
    },
    [commitColumns]
  );

  const resetToDefaults = useCallback(() => {
    commitColumns(() => defaultColumns);
  }, [commitColumns, defaultColumns]);

  const columnOrder = useMemo(
    () => localColumns.map((column) => column.id),
    [localColumns]
  );
  const columnVisibility = useMemo<VisibilityState>(
    () =>
      Object.fromEntries(
        localColumns.map((column) => [column.id, column.visible])
      ),
    [localColumns]
  );
  const totalCount = localColumns.length;
  const isDefaultLayout = useMemo(
    () => areColumnLayoutsEqual(localColumns, defaultColumns),
    [localColumns, defaultColumns]
  );

  return {
    columns: localColumns,
    columnOrder,
    columnVisibility,
    totalCount,
    isDefaultLayout,
    isLoading: isPreferencesLoading,
    isSaving,
    reorderColumns,
    resetToDefaults
  };
}
