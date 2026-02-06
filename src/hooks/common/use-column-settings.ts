import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { hooks as userPreferencesHooks } from '@/api/user-preferences/hooks';
import { userPreferencesKeys } from '@/api/user-preferences/keys';
import type {
  TablePreferences,
  UserPreferencesResponse
} from '@/api/user-preferences/types';
import { useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';

const DEBOUNCE_DELAY = 600;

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

function buildDefaultColumns<TData>(
  rawColumns: ColumnDef<TData, unknown>[]
): ColumnInfo[] {
  return rawColumns
    .map((col) => ({
      id: getColumnId(col),
      header: getColumnHeader(col),
      visible: true
    }))
    .filter((col) => col.id !== '' && col.id !== 'actions');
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
  const queryClient = useQueryClient();

  const [localColumns, setLocalColumns] = useState<ColumnInfo[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localColumnsRef = useRef<ColumnInfo[]>([]);

  const { data: preferencesData, isLoading: isPreferencesLoading } =
    userPreferencesHooks.useGetUserPreferences();

  const updateMutation = userPreferencesHooks.useUpdateUserPreferences();
  const mutateRef = useRef(updateMutation.mutate);
  mutateRef.current = updateMutation.mutate;

  const defaultColumns = useMemo(
    () => buildDefaultColumns(rawColumns),
    [rawColumns]
  );

  useEffect(() => {
    if (isPreferencesLoading) {
      return;
    }

    const serverPreferences = preferencesData?.tablePreferences ?? {};
    const merged = mergeWithSavedPreferences(
      defaultColumns,
      serverPreferences,
      tableId
    );
    setLocalColumns(merged);
    setIsInitialized(true);
  }, [defaultColumns, tableId, isPreferencesLoading, preferencesData]);

  useEffect(() => {
    localColumnsRef.current = localColumns;
  }, [localColumns]);

  const persistToServer = useCallback(
    (newColumns: ColumnInfo[]) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        const cached = queryClient.getQueryData<UserPreferencesResponse>(
          userPreferencesKeys.detail()
        );
        const existingTablePreferences = cached?.tablePreferences ?? {};

        const updatedTablePreferences: TablePreferences = {
          ...existingTablePreferences,
          [tableId]: {
            columnOrder: newColumns.map((col) => ({
              columnId: col.id,
              visible: col.visible
            }))
          }
        };

        queryClient.setQueryData<UserPreferencesResponse>(
          userPreferencesKeys.detail(),
          (old) => {
            if (!old) return old;
            return {
              ...old,
              tablePreferences: updatedTablePreferences
            };
          }
        );

        mutateRef.current({
          tablePreferences: updatedTablePreferences
        });
      }, DEBOUNCE_DELAY);
    },
    [tableId, queryClient]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const setColumnVisibility = useCallback(
    (columnId: string, visible: boolean) => {
      setLocalColumns((prev) => {
        const target = prev.find((col) => col.id === columnId);
        if (!target || target.visible === visible) {
          return prev;
        }

        if (!visible) {
          const visibleCount = prev.filter((col) => col.visible).length;
          if (target.visible && visibleCount <= 1) {
            return prev;
          }
        }

        const newColumns = prev.map((col) =>
          col.id === columnId ? { ...col, visible } : col
        );

        if (areColumnLayoutsEqual(prev, newColumns)) {
          return prev;
        }

        persistToServer(newColumns);
        return newColumns;
      });
    },
    [persistToServer]
  );

  const setAllVisibility = useCallback(
    (visible: boolean) => {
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

        persistToServer(newColumns);
        return newColumns;
      });
    },
    [persistToServer]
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

        persistToServer(newColumns);
        return newColumns;
      });
    },
    [persistToServer]
  );

  const resetToDefaults = useCallback(() => {
    setLocalColumns((prev) => {
      if (areColumnLayoutsEqual(prev, defaultColumns)) {
        return prev;
      }

      persistToServer(defaultColumns);
      return defaultColumns;
    });
  }, [defaultColumns, persistToServer]);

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
    isLoading: !isInitialized,
    isSaving: updateMutation.isPending,
    setColumnVisibility,
    setAllVisibility,
    toggleVisibility,
    reorderColumns,
    resetToDefaults
  };
}
