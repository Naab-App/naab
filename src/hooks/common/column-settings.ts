import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { i18n } from '@/integrations/i18n/config';
import {
  buildTablePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences';
import { useDebouncer } from '@tanstack/react-pacer';
import type { ColumnDef, VisibilityState } from '@tanstack/react-table';
import { toast } from 'sonner';
import { useLiveUserPreferences } from '@/hooks/core/user-preferences-sync';
import type { TablePreferences } from '@/stores/user-preferences';

const DEBOUNCE_DELAY = 600;
const MIN_VISIBLE_COLUMNS_TOAST_ID = 'column-settings-min-visible';

interface ColumnInfo {
  id: string;
  header: string;
  visible: boolean;
}

interface UseColumnSettingsOptions<TData> {
  tableId: string;
  columns: ColumnDef<TData, unknown>[];
  minVisibleColumns?: number;
}

export interface UseColumnSettingsReturn {
  columns: ColumnInfo[];
  columnOrder: string[];
  columnVisibility: VisibilityState;
  visibleCount: number;
  totalCount: number;
  minVisibleColumns: number;
  isDefaultLayout: boolean;
  isLoading: boolean;
  isSaving: boolean;
  setColumnVisibility: (columnId: string, visible: boolean) => void;
  setAllVisibility: (visible: boolean) => void;
  toggleVisibility: (columnId: string) => void;
  reorderColumns: (activeId: string, overId: string) => void;
  resetToDefaults: () => void;
}

function getColumnId<TData>(column: ColumnDef<TData, unknown>): string {
  if ('accessorKey' in column && column.accessorKey) {
    return String(column.accessorKey);
  }
  if ('id' in column && column.id) {
    return column.id;
  }

  return '';
}

function getColumnHeader<TData>(column: ColumnDef<TData, unknown>): string {
  if (typeof column.header === 'string') {
    return column.header;
  }

  return getColumnId(column);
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
      id: getColumnId(col),
      header: getColumnHeader(col),
      visible: col.meta?.columnSettingsDefaultVisible ?? true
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
        visible: saved.visible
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

function isAtMinVisibleColumns(columns: ColumnInfo[], min: number): boolean {
  return columns.filter((column) => column.visible).length <= min;
}

export function useColumnSettings<TData>(
  options: UseColumnSettingsOptions<TData>
): UseColumnSettingsReturn {
  const { tableId, columns: rawColumns } = options;
  const minVisible = options.minVisibleColumns ?? 1;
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
            visible: col.visible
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
  const showMinVisibleColumnsToast = useCallback(() => {
    toast.error(
      i18n.t('common.dataTable.minVisibleColumns', { count: minVisible }),
      { id: MIN_VISIBLE_COLUMNS_TOAST_ID }
    );
  }, [minVisible]);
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

  const setColumnVisibility = useCallback(
    (columnId: string, visible: boolean) => {
      const currentColumns = localColumnsRef.current;
      const target = currentColumns.find((col) => col.id === columnId);

      if (!target || target.visible === visible) {
        return;
      }

      if (
        !visible &&
        target.visible &&
        isAtMinVisibleColumns(currentColumns, minVisible)
      ) {
        showMinVisibleColumnsToast();

        return;
      }

      commitColumns((previousColumns) => {
        return previousColumns.map((col) =>
          col.id === columnId ? { ...col, visible } : col
        );
      });
    },
    [commitColumns, minVisible, showMinVisibleColumnsToast]
  );

  const setAllVisibility = useCallback(
    (visible: boolean) => {
      const currentColumns = localColumnsRef.current;
      if (!visible && isAtMinVisibleColumns(currentColumns, minVisible)) {
        showMinVisibleColumnsToast();

        return;
      }

      commitColumns((previousColumns) => {
        if (previousColumns.length === 0) {
          return previousColumns;
        }

        if (visible) {
          return previousColumns.map((col) =>
            col.visible ? col : { ...col, visible: true }
          );
        }

        const keepVisibleIds = new Set<string>();
        for (const col of previousColumns) {
          if (keepVisibleIds.size >= minVisible) break;
          if (col.visible) {
            keepVisibleIds.add(col.id);
          }
        }

        if (keepVisibleIds.size < minVisible) {
          for (const col of previousColumns) {
            if (keepVisibleIds.size >= minVisible) break;
            keepVisibleIds.add(col.id);
          }
        }

        return previousColumns.map((col) => {
          const nextVisibility = keepVisibleIds.has(col.id);

          return col.visible === nextVisibility
            ? col
            : { ...col, visible: nextVisibility };
        });
      });
    },
    [commitColumns, minVisible, showMinVisibleColumnsToast]
  );

  const toggleVisibility = useCallback(
    (columnId: string) => {
      const target = localColumnsRef.current.find((col) => col.id === columnId);
      if (!target) {
        return;
      }

      setColumnVisibility(columnId, !target.visible);
    },
    [setColumnVisibility]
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

  const visibleCount = useMemo(
    () => localColumns.filter((col) => col.visible).length,
    [localColumns]
  );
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
    visibleCount,
    totalCount,
    minVisibleColumns: minVisible,
    isDefaultLayout,
    isLoading: isPreferencesLoading,
    isSaving,
    setColumnVisibility,
    setAllVisibility,
    toggleVisibility,
    reorderColumns,
    resetToDefaults
  };
}
