import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useDebouncer } from '@tanstack/react-pacer';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';

import { i18n } from '@/integrations/i18n';

const DEBOUNCE_DELAY = 600;
const STORAGE_KEY = 'dms:data-table-preferences:v1';
const MIN_VISIBLE_COLUMNS_TOAST_ID = 'column-settings-min-visible';

interface TableColumnPreference {
  columnId: string;
  visible: boolean;
}

interface TablePreference {
  columnOrder: TableColumnPreference[];
}

interface TablePreferences {
  [tableId: string]: TablePreference;
}

interface ColumnInfo {
  id: string;
  header: string;
  visible: boolean;
}

interface UseColumnSettingsOptions<TData> {
  tableId: string;
  columns: ColumnDef<TData, unknown>[];
}

export interface UseColumnSettingsReturn {
  columns: ColumnInfo[];
  visibleCount: number;
  totalCount: number;
  isDefaultLayout: boolean;
  isLoading: boolean;
  isSaving: boolean;
  setColumnVisibility: (columnId: string, visible: boolean) => void;
  setAllVisibility: (visible: boolean) => void;
  toggleVisibility: (columnId: string) => void;
  reorderColumns: (activeId: string, overId: string) => void;
  resetToDefaults: () => void;
}

let inMemoryTablePreferences: TablePreferences = {};

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readStoredTablePreferences(): TablePreferences {
  const storage = getLocalStorage();
  if (!storage) {
    return inMemoryTablePreferences;
  }

  try {
    const rawValue = storage.getItem(STORAGE_KEY);
    if (!rawValue) {
      inMemoryTablePreferences = {};
      return {};
    }

    const parsed = JSON.parse(rawValue) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      inMemoryTablePreferences = {};
      return {};
    }

    const normalized: TablePreferences = {};
    for (const [tableId, tableValue] of Object.entries(
      parsed as Record<string, unknown>
    )) {
      if (!tableValue || typeof tableValue !== 'object') {
        continue;
      }

      const rawColumnOrder = (tableValue as { columnOrder?: unknown })
        .columnOrder;
      if (!Array.isArray(rawColumnOrder)) {
        continue;
      }

      const columnOrder: TableColumnPreference[] = [];
      for (const column of rawColumnOrder) {
        if (!column || typeof column !== 'object') {
          continue;
        }

        const columnId = (column as { columnId?: unknown }).columnId;
        const visible = (column as { visible?: unknown }).visible;

        if (typeof columnId !== 'string' || typeof visible !== 'boolean') {
          continue;
        }

        columnOrder.push({ columnId, visible });
      }

      if (columnOrder.length === 0) {
        continue;
      }

      normalized[tableId] = { columnOrder };
    }

    inMemoryTablePreferences = normalized;
    return normalized;
  } catch {
    return inMemoryTablePreferences;
  }
}

function writeStoredTablePreferences(preferences: TablePreferences): void {
  inMemoryTablePreferences = preferences;

  const storage = getLocalStorage();
  if (!storage) {
    return;
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Ignore localStorage write failures (quota/private mode).
  }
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

export function useColumnSettings<TData>(
  options: UseColumnSettingsOptions<TData>
): UseColumnSettingsReturn {
  const { tableId, columns: rawColumns } = options;

  const defaultColumns = useMemo(
    () => buildDefaultColumns(rawColumns),
    [rawColumns]
  );

  const [localColumns, setLocalColumns] = useState<ColumnInfo[]>(() =>
    mergeWithSavedPreferences(
      defaultColumns,
      readStoredTablePreferences(),
      tableId
    )
  );
  const [isSaving, setIsSaving] = useState(false);
  const localColumnsRef = useRef<ColumnInfo[]>([]);
  const persistDebouncer = useDebouncer(
    (newColumns: ColumnInfo[]) => {
      const existingTablePreferences = readStoredTablePreferences();

      const updatedTablePreferences: TablePreferences = {
        ...existingTablePreferences,
        [tableId]: {
          columnOrder: newColumns.map((col) => ({
            columnId: col.id,
            visible: col.visible
          }))
        }
      };

      writeStoredTablePreferences(updatedTablePreferences);
      setIsSaving(false);
    },
    { wait: DEBOUNCE_DELAY },
    () => null
  );

  useEffect(() => {
    const storedPreferences = readStoredTablePreferences();
    const merged = mergeWithSavedPreferences(
      defaultColumns,
      storedPreferences,
      tableId
    );
    setLocalColumns((prev) =>
      areColumnLayoutsEqual(prev, merged) ? prev : merged
    );
  }, [defaultColumns, tableId]);

  useEffect(() => {
    localColumnsRef.current = localColumns;
  }, [localColumns]);

  const persistToLocalStorage = useCallback(
    (newColumns: ColumnInfo[]) => {
      setIsSaving(true);
      persistDebouncer.maybeExecute(newColumns);
    },
    [persistDebouncer]
  );

  const setColumnVisibility = useCallback(
    (columnId: string, visible: boolean) => {
      const currentColumns = localColumnsRef.current;
      const target = currentColumns.find((col) => col.id === columnId);

      if (!target || target.visible === visible) {
        return;
      }

      if (!visible && target.visible) {
        const visibleCount = currentColumns.filter((col) => col.visible).length;
        if (visibleCount <= 1) {
          toast.error(i18n.t('common.dataTable.keepOneColumnVisible'), {
            id: MIN_VISIBLE_COLUMNS_TOAST_ID
          });
          return;
        }
      }

      setLocalColumns((prev) => {
        const newColumns = prev.map((col) =>
          col.id === columnId ? { ...col, visible } : col
        );

        if (areColumnLayoutsEqual(prev, newColumns)) {
          return prev;
        }

        persistToLocalStorage(newColumns);
        return newColumns;
      });
    },
    [persistToLocalStorage]
  );

  const setAllVisibility = useCallback(
    (visible: boolean) => {
      if (!visible) {
        const currentColumns = localColumnsRef.current;
        const visibleCount = currentColumns.filter((col) => col.visible).length;
        if (visibleCount <= 1) {
          toast.error(i18n.t('common.dataTable.keepOneColumnVisible'), {
            id: MIN_VISIBLE_COLUMNS_TOAST_ID
          });
          return;
        }
      }

      setLocalColumns((prev) => {
        if (prev.length === 0) {
          return prev;
        }

        const keepVisibleId =
          prev.find((col) => col.visible)?.id ?? prev[0]?.id;

        const newColumns = prev.map((col) => {
          const nextVisibility = visible ? true : col.id === keepVisibleId;

          return col.visible === nextVisibility
            ? col
            : { ...col, visible: nextVisibility };
        });

        if (areColumnLayoutsEqual(prev, newColumns)) {
          return prev;
        }

        persistToLocalStorage(newColumns);
        return newColumns;
      });
    },
    [persistToLocalStorage]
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
      setLocalColumns((prev) => {
        const oldIndex = prev.findIndex((col) => col.id === activeId);
        const newIndex = prev.findIndex((col) => col.id === overId);

        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return prev;
        }

        const newColumns = [...prev];
        const [removed] = newColumns.splice(oldIndex, 1);
        if (removed) {
          newColumns.splice(newIndex, 0, removed);
        }

        if (areColumnLayoutsEqual(prev, newColumns)) {
          return prev;
        }

        persistToLocalStorage(newColumns);
        return newColumns;
      });
    },
    [persistToLocalStorage]
  );

  const resetToDefaults = useCallback(() => {
    setLocalColumns((prev) => {
      if (areColumnLayoutsEqual(prev, defaultColumns)) {
        return prev;
      }

      persistToLocalStorage(defaultColumns);
      return defaultColumns;
    });
  }, [defaultColumns, persistToLocalStorage]);

  const visibleCount = useMemo(
    () => localColumns.filter((col) => col.visible).length,
    [localColumns]
  );
  const totalCount = localColumns.length;
  const isDefaultLayout = useMemo(
    () => areColumnLayoutsEqual(localColumns, defaultColumns),
    [localColumns, defaultColumns]
  );

  return {
    columns: localColumns,
    visibleCount,
    totalCount,
    isDefaultLayout,
    isLoading: false,
    isSaving,
    setColumnVisibility,
    setAllVisibility,
    toggleVisibility,
    reorderColumns,
    resetToDefaults
  };
}
