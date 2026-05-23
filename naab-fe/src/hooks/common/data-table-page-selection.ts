import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { DataTableSelectionState } from '@/@types/common/data-table';
import type { Row } from '@tanstack/react-table';

interface DataTablePageSelectionProps<TData> {
  selection: DataTablePageProps<TData, unknown>['selection'];
  tableData: TData[];
  visibleRows: Row<TData>[];
}

export interface DataTablePageSelectionResult<TData> {
  selectionState: DataTableSelectionState<TData> | undefined;
  selectionActions: ReactNode;
}

export function useDataTablePageSelection<TData>(
  props: DataTablePageSelectionProps<TData>
): DataTablePageSelectionResult<TData> {
  const [selectedRowsById, setSelectedRowsById] = useState<Map<string, TData>>(
    () => new Map()
  );

  const clearSelection = useCallback(() => {
    setSelectedRowsById((current) =>
      current.size === 0 ? current : new Map()
    );
  }, []);

  const handleToggleSelectedRow = useCallback(
    (row: TData, selected: boolean) => {
      const selection = props.selection;
      if (!selection || selection.isRowSelectable?.(row) === false) {
        return;
      }
      const rowId = selection.getRowId(row);
      setSelectedRowsById((current) => {
        if (
          (selected && current.has(rowId) && current.get(rowId) === row) ||
          (!selected && !current.has(rowId))
        ) {
          return current;
        }
        const next = new Map(current);
        if (selected) next.set(rowId, row);
        else next.delete(rowId);

        return next;
      });
    },
    [props.selection]
  );

  const visibleSelectableRows = useMemo(() => {
    if (!props.selection) return [];

    return props.visibleRows
      .map((row) => row.original)
      .filter((row) => props.selection?.isRowSelectable?.(row) ?? true);
  }, [props.selection, props.visibleRows]);

  const handleToggleAllVisibleRows = useCallback(
    (selected: boolean) => {
      const selection = props.selection;
      if (!selection) return;

      setSelectedRowsById((current) => {
        const next = new Map(current);
        let changed = false;
        for (const row of visibleSelectableRows) {
          const rowId = selection.getRowId(row);
          if (selected) {
            if (!next.has(rowId) || next.get(rowId) !== row) {
              next.set(rowId, row);
              changed = true;
            }
          } else if (next.delete(rowId)) {
            changed = true;
          }
        }

        return changed ? next : current;
      });
    },
    [props.selection, visibleSelectableRows]
  );

  const selectedRows = useMemo(
    () => Array.from(selectedRowsById.values()),
    [selectedRowsById]
  );
  const selectedRowIds = useMemo(
    () => new Set(selectedRowsById.keys()),
    [selectedRowsById]
  );

  const selectionState = useMemo<DataTableSelectionState<TData> | undefined>(
    () => {
      const selection = props.selection;
      if (!selection) return undefined;

      const isAllVisibleRowsSelected =
        visibleSelectableRows.length > 0 &&
        visibleSelectableRows.every((row) =>
          selectedRowIds.has(selection.getRowId(row))
        );
      const isSomeVisibleRowsSelected = visibleSelectableRows.some((row) =>
        selectedRowIds.has(selection.getRowId(row))
      );

      return {
        selectedRows,
        selectedCount: selectedRows.length,
        selectedRowIds,
        isAllVisibleRowsSelected,
        isSomeVisibleRowsSelected,
        getRowId: selection.getRowId,
        isRowSelected: (row) => selectedRowIds.has(selection.getRowId(row)),
        isRowSelectable: (row) => selection.isRowSelectable?.(row) ?? true,
        onToggleRow: handleToggleSelectedRow,
        onToggleAllVisibleRows: handleToggleAllVisibleRows,
        clearSelection
      };
    },
    [
      clearSelection,
      handleToggleAllVisibleRows,
      handleToggleSelectedRow,
      props.selection,
      selectedRowIds,
      selectedRows,
      visibleSelectableRows
    ]
  );

  const selectionActions = useMemo(() => {
    if (!selectionState || selectionState.selectedCount === 0) return null;

    return props.selection?.renderActions?.(selectionState) ?? null;
  }, [props.selection, selectionState]);

  useEffect(() => {
    if (!props.selection) clearSelection();
  }, [clearSelection, props.selection]);

  useEffect(() => {
    const selection = props.selection;
    if (!selection || props.tableData.length === 0) return;

    setSelectedRowsById((current) => {
      if (current.size === 0) return current;
      const next = new Map(current);
      let changed = false;
      for (const row of props.tableData) {
        const rowId = selection.getRowId(row);
        if (next.has(rowId) && next.get(rowId) !== row) {
          next.set(rowId, row);
          changed = true;
        }
      }

      return changed ? next : current;
    });
  }, [props.selection, props.tableData]);

  return { selectionState, selectionActions };
}
