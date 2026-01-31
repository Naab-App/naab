import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { ColumnDef } from '@tanstack/react-table';

import type {
  TableColumnPreference,
  TablePreferences
} from '@/api/user-preferences';
import { userPreferences } from '@/api/user-preferences';

const DEBOUNCE_DELAY = 500;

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
  isLoading: boolean;
  isSaving: boolean;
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

export function useColumnSettings<TData>(
  options: UseColumnSettingsOptions<TData>
): UseColumnSettingsReturn {
  const { tableId, columns: rawColumns } = options;

  const { data: preferencesData, isLoading: isLoadingPreferences } =
    userPreferences.useGetUserPreferences();

  const updatePreferences = userPreferences.useUpdateUserPreferences();

  const [localColumns, setLocalColumns] = useState<ColumnInfo[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const defaultColumns = useMemo(() => {
    return rawColumns
      .map((col) => ({
        id: getColumnId(col),
        header: getColumnHeader(col),
        visible: true
      }))
      .filter((col) => col.id !== '' && col.id !== 'actions');
  }, [rawColumns]);

  useEffect(() => {
    if (isLoadingPreferences) {
      return;
    }

    const savedPreferences = preferencesData?.tablePreferences?.[tableId];

    if (!savedPreferences?.columnOrder?.length) {
      setLocalColumns(defaultColumns);
      return;
    }

    const savedOrder = savedPreferences.columnOrder;
    const savedMap = new Map(savedOrder.map((col) => [col.columnId, col]));
    const defaultMap = new Map(defaultColumns.map((col) => [col.id, col]));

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

    for (const defaultCol of defaultColumns) {
      if (!savedMap.has(defaultCol.id)) {
        orderedColumns.push(defaultCol);
      }
    }

    setLocalColumns(orderedColumns);
  }, [defaultColumns, isLoadingPreferences, preferencesData, tableId]);

  const savePreferences = useCallback(
    (newColumns: ColumnInfo[]) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        const columnOrder: TableColumnPreference[] = newColumns.map((col) => ({
          columnId: col.id,
          visible: col.visible
        }));

        const currentTablePreferences =
          preferencesData?.tablePreferences ?? {};
        const newTablePreferences: TablePreferences = {
          ...currentTablePreferences,
          [tableId]: { columnOrder }
        };

        updatePreferences.mutate({ tablePreferences: newTablePreferences });
      }, DEBOUNCE_DELAY);
    },
    [preferencesData, tableId, updatePreferences]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const toggleVisibility = useCallback(
    (columnId: string) => {
      setLocalColumns((prev) => {
        const newColumns = prev.map((col) =>
          col.id === columnId ? { ...col, visible: !col.visible } : col
        );
        savePreferences(newColumns);
        return newColumns;
      });
    },
    [savePreferences]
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

        savePreferences(newColumns);
        return newColumns;
      });
    },
    [savePreferences]
  );

  const resetToDefaults = useCallback(() => {
    setLocalColumns(defaultColumns);
    savePreferences(defaultColumns);
  }, [defaultColumns, savePreferences]);

  return {
    columns: localColumns,
    isLoading: isLoadingPreferences,
    isSaving: updatePreferences.isPending,
    toggleVisibility,
    reorderColumns,
    resetToDefaults
  };
}
