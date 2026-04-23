import * as React from 'react';
import type { BulkRestockItem, StockItemListItem } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface RestockItem extends BulkRestockItem {
  name: string;
  assetValue: number;
}

interface MinimalStockItem {
  id: string;
  name: string;
  assetValue: number;
}

export type RestockDialogHook = ReturnType<typeof useRestockDialog>;

export function useRestockDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>('');
  const [items, setItems] = React.useState<Map<string, RestockItem>>(new Map());
  const [notes, setNotes] = React.useState('');
  const [recordExpense, setRecordExpense] = React.useState(true);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = React.useState(false);

  const bulkRestock = useMutation(
    convexApi.stockItems.bulkRestockForActiveClinic
  );

  const handleOpen = React.useCallback(() => {
    setSelectedBranchId('');
    setItems(new Map());
    setNotes('');
    setRecordExpense(true);
    setHasAttemptedSubmit(false);
    setIsOpen(true);
  }, []);

  const handleOpenWithItem = React.useCallback(
    (item: MinimalStockItem, branchId?: string) => {
      setSelectedBranchId(branchId ?? '');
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
    []
  );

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

  const handleSelectBranch = React.useCallback((branchId: string) => {
    setSelectedBranchId(branchId);
    setHasAttemptedSubmit(false);
  }, []);

  const handleSubmit = React.useCallback(() => {
    setHasAttemptedSubmit(true);
    if (!selectedBranchId || items.size === 0) {
      return;
    }

    const restockItems = Array.from(items.values()).map((item) => ({
      stockItemId: item.stockItemId,
      quantity: item.quantity
    }));

    void bulkRestock({
      branchId: selectedBranchId,
      items: restockItems,
      notes: notes || undefined,
      recordExpense
    })
      .then(() => {
        toast.success(t('stock.restockDialog.success'));
        handleClose();
      })
      .catch(() => {
        toast.error(t('stock.restockDialog.error'));
      });
  }, [
    selectedBranchId,
    items,
    notes,
    recordExpense,
    bulkRestock,
    t,
    handleClose
  ]);

  const itemsArray = React.useMemo(() => Array.from(items.values()), [items]);

  const totalExpenseAmount = React.useMemo(() => {
    return Array.from(items.values()).reduce(
      (total, item) => total + item.assetValue * item.quantity,
      0
    );
  }, [items]);

  const canSubmit = items.size > 0 && selectedBranchId !== '';
  const showBranchError = hasAttemptedSubmit && !selectedBranchId;

  return {
    isOpen,
    selectedBranchId,
    items: itemsArray,
    itemsMap: items,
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
    handleSelectBranch,
    addItem,
    removeItem,
    updateQuantity,
    handleSubmit
  };
}
