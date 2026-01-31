import * as React from 'react';

import { PackageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { StockItemListItem } from '@/api/stock/types';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { ProductPicker } from '@/components/pages/_app/stock/restock-dialog/product-picker';
import { RestockTable } from '@/components/pages/_app/stock/restock-dialog/restock-table';
import { Label } from '@/components/ui/label';

interface StockItem {
  stockItemId: string;
  name: string;
  quantity: number;
  maxQuantity?: number;
}

interface VisitStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchId: string;
  items: StockItem[];
  onSave: (items: StockItem[]) => void;
}

export function VisitStockDialog(props: VisitStockDialogProps) {
  const { t } = useTranslation();
  const [localItems, setLocalItems] = React.useState<Map<string, StockItem>>(
    new Map()
  );

  React.useEffect(() => {
    if (props.open) {
      const itemsMap = new Map<string, StockItem>();
      for (const item of props.items) {
        itemsMap.set(item.stockItemId, item);
      }
      setLocalItems(itemsMap);
    }
  }, [props.open, props.items]);

  const selectedIds = new Set(localItems.keys());
  const itemsArray = Array.from(localItems.values()).map((item) => ({
    stockItemId: item.stockItemId,
    name: item.name,
    quantity: item.quantity,
    maxQuantity: item.maxQuantity
  }));

  const handleAddItem = React.useCallback((stockItem: StockItemListItem) => {
    setLocalItems((prev) => {
      const newItems = new Map(prev);
      if (!newItems.has(stockItem.id)) {
        newItems.set(stockItem.id, {
          stockItemId: stockItem.id,
          name: stockItem.name,
          quantity: 1,
          maxQuantity: stockItem.quantity
        });
      }
      return newItems;
    });
  }, []);

  const handleRemoveItem = React.useCallback((stockItemId: string) => {
    setLocalItems((prev) => {
      const newItems = new Map(prev);
      newItems.delete(stockItemId);
      return newItems;
    });
  }, []);

  const handleUpdateQuantity = React.useCallback(
    (stockItemId: string, quantity: number) => {
      setLocalItems((prev) => {
        const newItems = new Map(prev);
        const item = newItems.get(stockItemId);
        if (item) {
          newItems.set(stockItemId, { ...item, quantity });
        }
        return newItems;
      });
    },
    []
  );

  const handleSave = () => {
    props.onSave(Array.from(localItems.values()));
    props.onOpenChange(false);
  };

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={t('treatmentPlanPage.visitStockDialog.title')}
      icon={PackageIcon}
      maxWidth="sm:max-w-[500px]"
      cancelLabel={t('treatmentPlanPage.visitStockDialog.cancel')}
      confirmLabel={t('treatmentPlanPage.visitStockDialog.confirm')}
      onConfirm={handleSave}
    >
      <div className="flex flex-col gap-4 px-6 py-4">
        <div className="flex flex-col gap-y-3">
          <div className="flex items-center justify-between">
            <Label>{t('stock.restockDialog.products')}</Label>
            <ProductPicker
              branchId={props.branchId}
              selectedIds={selectedIds}
              onSelect={handleAddItem}
              onRemove={handleRemoveItem}
            />
          </div>
          {itemsArray.length > 0 ? (
            <div className="border border-border-default rounded-xl overflow-hidden max-h-64 overflow-y-auto">
              <RestockTable
                items={itemsArray}
                onUpdateQuantity={handleUpdateQuantity}
              />
            </div>
          ) : (
            <div className="border border-border-default rounded-xl p-5 text-center">
              <p className="text-sm text-text-tertiary">
                {t('stock.restockDialog.noProductsAdded')}
              </p>
            </div>
          )}
        </div>
      </div>
    </DialogWrapper>
  );
}
