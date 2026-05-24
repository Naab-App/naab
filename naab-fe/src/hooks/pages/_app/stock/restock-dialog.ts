import * as React from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import {
  type BulkRestockItem,
  type StockItemListItem,
  hooks as stockHooks
} from '@/lib/convex/data/stock';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import {
  prefetchRestockDialogWarmQueries,
  prefetchStockProductPickerConvexQueries
} from '@/hooks/pages/_app/stock/equipment-stock-picker-prefetch';
import { canUseStockRestockAction } from '@/hooks/pages/_app/stock/stock-form-permissions';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

interface RestockItem extends BulkRestockItem {
  name: string;
  assetValue: number;
}

interface MinimalStockItem {
  id: string;
  name: string;
  assetValue: number;
}

const RESTOCK_TABLE_ROW_HEIGHT = 58;
const RESTOCK_TABLE_MAX_VISIBLE_ROWS = 3;

export type RestockDialogHook = ReturnType<typeof useRestockDialog>;

export function useRestockDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const permissions = usePermissions();
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const [isOpen, setIsOpen] = React.useState(false);
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>('');
  const [items, setItems] = React.useState<Map<string, RestockItem>>(new Map());
  const [notes, setNotes] = React.useState('');
  const [recordExpense, setRecordExpense] = React.useState(true);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = React.useState(false);

  const branchesQuery = branchesHooks.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: isOpen }
  );
  const branches = React.useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );
  const isSingleBranchMode =
    (branchesQuery.data?.meta.total ??
      activeClinicData?.branchesCount ??
      branches.length) === 1;
  const defaultBranchId = useDefaultBranchId(branches);
  const isAllBranchesSelected =
    selectedBranchId === ALL_BRANCH_STOCK_SCOPE_VALUE;

  const stockCatalogQuery = stockHooks.useGetStockItems(
    { limit: 1 },
    { enabled: isOpen }
  );
  const bulkRestock = stockHooks.useBulkRestock();
  const canRefillStock = canUseStockRestockAction({
    isPermissionsReady: permissions.isPermissionsReady,
    hasStockUpdatePermission: permissions.hasPermission(
      PERMISSIONS.STOCK_UPDATE
    ),
    hasStockRefillPermission: permissions.hasPermission(
      PERMISSIONS.STOCK_REFILL
    )
  });

  const handleOpen = React.useCallback(() => {
    if (!canRefillStock) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    prefetchRestockDialogWarmQueries(queryClient, defaultBranchId ?? '');
    setSelectedBranchId(defaultBranchId ?? '');
    setItems(new Map());
    setNotes('');
    setRecordExpense(true);
    setHasAttemptedSubmit(false);
    setIsOpen(true);
  }, [canRefillStock, defaultBranchId, queryClient, t]);

  const handleOpenWithItem = React.useCallback(
    (item: MinimalStockItem, branchId?: string) => {
      if (!canRefillStock) {
        toast.error(t('errors.permissionDenied'));

        return;
      }

      prefetchRestockDialogWarmQueries(
        queryClient,
        branchId ?? defaultBranchId ?? ''
      );
      setSelectedBranchId(branchId ?? defaultBranchId ?? '');
      setNotes('');
      setRecordExpense(true);
      setHasAttemptedSubmit(false);
      setItems(
        new Map([
          [
            item.id,
            {
              stockItemId: item.id,
              name: item.name,
              quantity: 1,
              assetValue: item.assetValue
            }
          ]
        ])
      );
      setIsOpen(true);
    },
    [canRefillStock, defaultBranchId, queryClient, t]
  );

  React.useEffect(() => {
    if (!isOpen || !permissions.isPermissionsReady || canRefillStock) {
      return;
    }

    setIsOpen(false);
    toast.error(t('errors.permissionDenied'));
  }, [canRefillStock, isOpen, permissions.isPermissionsReady, t]);

  React.useEffect(() => {
    if (!isOpen || selectedBranchId || !defaultBranchId) {
      return;
    }

    prefetchStockProductPickerConvexQueries(
      queryClient,
      defaultBranchId,
      false
    );
    setSelectedBranchId(defaultBranchId);
  }, [defaultBranchId, isOpen, queryClient, selectedBranchId]);

  const handleClose = React.useCallback(() => {
    setIsOpen(false);
  }, []);

  const addItem = React.useCallback((stockItem: StockItemListItem) => {
    setItems((prev) => {
      const newItems = new Map(prev);
      if (!newItems.has(stockItem.id)) {
        newItems.set(stockItem.id, {
          stockItemId: stockItem.id,
          name: stockItem.name,
          quantity: 1,
          assetValue: Number(stockItem.assetValue) || 0
        });
      }

      return newItems;
    });
  }, []);

  const removeItem = React.useCallback((stockItemId: string) => {
    setItems((prev) => {
      const newItems = new Map(prev);
      newItems.delete(stockItemId);

      return newItems;
    });
  }, []);

  const updateQuantity = React.useCallback(
    (stockItemId: string, quantity: number) => {
      setItems((prev) => {
        const newItems = new Map(prev);
        const item = newItems.get(stockItemId);
        if (item) {
          if (quantity <= 0) {
            newItems.delete(stockItemId);

            return newItems;
          }
          newItems.set(stockItemId, { ...item, quantity });
        }

        return newItems;
      });
    },
    []
  );

  const handleSelectBranch = React.useCallback(
    (branchId: string) => {
      prefetchStockProductPickerConvexQueries(queryClient, branchId, false);
      setSelectedBranchId(branchId);
      setHasAttemptedSubmit(false);
    },
    [queryClient]
  );

  const prefetchProductPicker = React.useCallback(() => {
    prefetchStockProductPickerConvexQueries(
      queryClient,
      selectedBranchId,
      false
    );
  }, [queryClient, selectedBranchId]);

  const handleSubmit = React.useCallback(() => {
    setHasAttemptedSubmit(true);
    if (
      !selectedBranchId ||
      items.size === 0 ||
      (isAllBranchesSelected && branches.length === 0)
    ) {
      return;
    }

    const restockItems = Array.from(items.values()).map((item) => ({
      stockItemId: item.stockItemId,
      quantity: item.quantity
    }));

    handleClose();
    void bulkRestock
      .mutateAsync({
        ...(isAllBranchesSelected
          ? {
              allBranches: true,
              branchIds: branches.map((branch) => branch.id)
            }
          : { branchId: selectedBranchId }),
        items: restockItems,
        notes: notes || undefined,
        recordExpense
      })
      .then(() => {
        toast.success(t('stock.restockDialog.success'));
      })
      .catch(() => {
        toast.error(t('stock.restockDialog.error'));
      });
  }, [
    selectedBranchId,
    isAllBranchesSelected,
    branches.length,
    items,
    notes,
    recordExpense,
    bulkRestock,
    t,
    handleClose
  ]);

  const itemsArray = React.useMemo(() => Array.from(items.values()), [items]);

  const tableVisibleRowCount = React.useMemo(() => {
    const stockItemsCount = Math.max(
      stockCatalogQuery.data?.meta.total ?? 0,
      items.size
    );

    return Math.min(stockItemsCount, RESTOCK_TABLE_MAX_VISIBLE_ROWS);
  }, [items.size, stockCatalogQuery.data?.meta.total]);

  const tableContentMinHeight =
    tableVisibleRowCount * RESTOCK_TABLE_ROW_HEIGHT;

  const totalExpenseAmount = React.useMemo(() => {
    const branchMultiplier = isAllBranchesSelected ? branches.length : 1;

    return Array.from(items.values()).reduce(
      (total, item) =>
        total + item.assetValue * item.quantity * branchMultiplier,
      0
    );
  }, [branches.length, isAllBranchesSelected, items]);

  const canSubmit =
    items.size > 0 &&
    selectedBranchId !== '' &&
    (!isAllBranchesSelected || branches.length > 0);
  const showBranchError = hasAttemptedSubmit && !selectedBranchId;

  return {
    isOpen,
    canRefillStock,
    branches,
    isSingleBranchMode,
    isBranchesLoading: isOpen && branchesQuery.isPending,
    selectedBranchId,
    isAllBranchesSelected,
    items: itemsArray,
    itemsMap: items,
    tableContentMinHeight,
    tableVisibleRowCount,
    notes,
    recordExpense,
    totalExpenseAmount,
    canSubmit,
    showBranchError,
    setSelectedBranchId,
    setNotes,
    setRecordExpense,
    handleOpen,
    handleOpenWithItem,
    handleClose,
    prefetchProductPicker,
    handleSelectBranch,
    addItem,
    removeItem,
    updateQuantity,
    handleSubmit
  };
}
