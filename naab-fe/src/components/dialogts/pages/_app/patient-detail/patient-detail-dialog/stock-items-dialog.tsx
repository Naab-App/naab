import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DraftStockItem } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/stock-items-dialog';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import { hooks as stockHooks } from '@/lib/convex/data/stock';
import {
  CheckIcon,
  CubeIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { ProductImage } from '@/components/common/product-image';
import { QuantityStepper } from '@/components/common/quantity-stepper';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogCancelButton,
  DialogFooter,
  DialogWrapper
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { useProductPicker } from '@/hooks/pages/_app/stock/product-picker';

interface StockItemsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchId: string;
  stockItems: VisitStockItem[];
  onSelectStockItem: (item: StockItemListItem, quantity: number) => void;
  onUpdateStockItemQuantity: (stockItemId: string, quantity: number) => void;
  onRemoveStockItem: (itemId: string) => void;
  t: TFunction;
}

export function StockItemsDialog(props: StockItemsDialogProps) {
  const {
    open,
    onOpenChange,
    branchId,
    stockItems,
    onSelectStockItem,
    onUpdateStockItemQuantity,
    onRemoveStockItem,
    t
  } = props;

  const [searchQuery, setSearchQuery] = useState('');
  const [draftItems, setDraftItems] = useState<DraftStockItem[]>([]);
  const snapshotRef = useRef<DraftStockItem[]>([]);
  const initialBranchIdRef = useRef(branchId);

  useEffect(() => {
    if (open) {
      const snapshot = stockItems.map((item) => ({ ...item }));
      setDraftItems(snapshot);
      snapshotRef.current = snapshot;
      initialBranchIdRef.current = branchId;
    }
  }, [open, stockItems, branchId]);

  const draftSelectedIds = useMemo(
    () => new Set(draftItems.map((item) => item.stockItemId)),
    [draftItems]
  );

  const handleDraftSelect = useCallback((item: StockItemListItem) => {
    setDraftItems((prev) => {
      if (prev.some((d) => d.stockItemId === item.id)) {
        return prev.filter((d) => d.stockItemId !== item.id);
      }

      const availableQuantity = Math.max(
        0,
        Math.floor(Number(item.quantity ?? 0))
      );
      if (availableQuantity < 1) {
        return prev;
      }

      return [
        ...prev,
        {
          id: `draft-${item.id}`,
          stockItemId: item.id,
          name: item.name,
          imageUrl: item.imageUrl,
          quantity: 1,
          maxQuantity: availableQuantity,
          assetValue: item.assetValue
        }
      ];
    });
  }, []);

  const handleDraftRemove = useCallback((stockItemId: string) => {
    setDraftItems((prev) => prev.filter((d) => d.stockItemId !== stockItemId));
  }, []);

  const productPicker = useProductPicker({
    branchId,
    selectedIds: draftSelectedIds,
    onSelect: handleDraftSelect,
    onRemove: handleDraftRemove,
    excludeOutOfStock: true
  });

  const handleDraftUpdateQuantity = useCallback(
    (itemId: string, quantity: number) => {
      const normalizedQuantity = Math.max(0, Math.floor(quantity));
      if (normalizedQuantity === 0) {
        setDraftItems((prev) => prev.filter((d) => d.id !== itemId));
      } else {
        setDraftItems((prev) =>
          prev.map((d) =>
            d.id === itemId ? { ...d, quantity: normalizedQuantity } : d
          )
        );
      }
    },
    []
  );

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return draftItems;
    const query = searchQuery.trim().toLowerCase();

    return draftItems.filter((item) => item.name.toLowerCase().includes(query));
  }, [draftItems, searchQuery]);
  const isDraftListEmpty = draftItems.length === 0;
  const emptyDraftListTitle =
    isDraftListEmpty || !searchQuery.trim()
      ? t('stock.restockDialog.emptyStateTitle')
      : t('common.dataTable.criteriaEmptyTitle');

  const { handleOpenChange: closeProductPicker } = productPicker;

  const handleClose = useCallback(
    (nextOpen: boolean) => {
      onOpenChange(nextOpen);
      if (!nextOpen) {
        setSearchQuery('');
        closeProductPicker(false);
      }
    },
    [onOpenChange, closeProductPicker]
  );

  const handleSave = useCallback(() => {
    const original = snapshotRef.current;
    const originalMap = new Map(original.map((item) => [item.id, item]));
    const draftMap = new Map(draftItems.map((item) => [item.id, item]));

    for (const item of original) {
      if (!draftMap.has(item.id)) {
        onRemoveStockItem(item.id);
      }
    }

    for (const item of draftItems) {
      const orig = originalMap.get(item.id);
      if (!orig) {
        onSelectStockItem(
          {
            id: item.stockItemId,
            name: item.name,
            imageUrl: item.imageUrl,
            assetValue: item.assetValue
          } as StockItemListItem,
          item.quantity
        );
      } else if (orig.quantity !== item.quantity) {
        onUpdateStockItemQuantity(item.id, item.quantity);
      }
    }

    handleClose(false);
  }, [
    draftItems,
    onRemoveStockItem,
    onSelectStockItem,
    onUpdateStockItemQuantity,
    handleClose
  ]);

  return (
    <DialogWrapper
      open={open}
      onOpenChange={handleClose}
      title={t('stock.restockDialog.products')}
      icon={CubeIcon}
      maxWidth="md:max-w-[480px]"
      contentClassName="gap-0 overflow-hidden"
      bodyClassName="gap-0 overflow-hidden"
      hideFooter
      footer={
        <DialogFooter>
          <DialogCancelButton layout="grow">
            {t('common.close')}
          </DialogCancelButton>
          <Button
            type="button"
            variant="primary"
            size="lgTall"
            layout="grow"
            onClick={handleSave}
          >
            {t('common.saveChanges')}
          </Button>
        </DialogFooter>
      }
    >
      <div className="shrink-0 px-4 pt-3 pb-2 flex items-center gap-2">
        <Input
          size="lg"
          className="flex-1 min-w-0"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`${t('stock.restockDialog.searchPlaceholder')}\u2026`}
          prefixIcon={
            <MagnifyingGlassIcon className="size-4.5" weight="regular" />
          }
          autoFocus
        />
        <ProductPickerAction productPicker={productPicker} t={t} />
      </div>
      <div className="mx-4 border-b border-border-subtle" />
      <div className="overflow-hidden">
        <div className="h-63 overflow-x-hidden overflow-y-auto overscroll-contain">
          {filteredItems.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CubeIcon className="size-5" weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>{emptyDraftListTitle}</EmptyTitle>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div className="flex flex-col gap-3 p-3">
              {filteredItems.map((item) => (
                <StockItemDraftRow
                  key={item.id}
                  item={item}
                  branchId={branchId}
                  isOpen={open}
                  reservedQuantity={
                    branchId === initialBranchIdRef.current
                      ? (snapshotRef.current.find(
                          (snapshotItem) =>
                            snapshotItem.stockItemId === item.stockItemId
                        )?.quantity ?? 0)
                      : 0
                  }
                  onChange={handleDraftUpdateQuantity}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </DialogWrapper>
  );
}

interface StockItemDraftRowProps {
  item: DraftStockItem;
  branchId: string;
  isOpen: boolean;
  reservedQuantity: number;
  onChange: (itemId: string, quantity: number) => void;
}

function StockItemDraftRow(props: StockItemDraftRowProps) {
  const { item, branchId, isOpen, reservedQuantity, onChange } = props;
  const branchStocksQuery = stockHooks.useGetBranchStocks(item.stockItemId, {
    enabled: isOpen
  });
  const availableQuantity = useMemo(() => {
    const branchStock = branchStocksQuery.data?.data.find(
      (stock) => stock.branchId === branchId
    );
    if (!branchStock) {
      return 0;
    }

    return Math.max(0, Math.floor(Number(branchStock.quantity)));
  }, [branchStocksQuery.data?.data, branchId]);
  const fallbackMaxQuantity =
    item.maxQuantity === undefined
      ? Math.max(item.quantity, reservedQuantity)
      : Math.max(item.maxQuantity, reservedQuantity);
  const maxQuantity = branchStocksQuery.data
    ? Math.max(0, availableQuantity + reservedQuantity, fallbackMaxQuantity)
    : fallbackMaxQuantity;

  useEffect(() => {
    if (!branchStocksQuery.data) {
      return;
    }
    if (item.quantity > maxQuantity) {
      onChange(item.id, maxQuantity);
    }
  }, [branchStocksQuery.data, item.id, item.quantity, maxQuantity, onChange]);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border-default bg-background-base p-3 transition-colors hover:bg-background-surface">
      <ProductImage name={item.name} imageUrl={item.imageUrl} size="md" />
      <TruncateText className="min-w-0 w-full flex-1 text-sm font-medium text-text-primary">
        {item.name}
      </TruncateText>
      <QuantityStepper
        size="md"
        value={Math.min(item.quantity, maxQuantity)}
        min={0}
        max={maxQuantity}
        onChange={(quantity) => onChange(item.id, quantity)}
        className="me-auto shrink-0"
      />
    </div>
  );
}

function ProductPickerAction(props: {
  productPicker: ReturnType<typeof useProductPicker>;
  t: TFunction;
}) {
  const getEmptyTitle = (isSearchActive: boolean) => {
    if (props.productPicker.emptyReason === 'noProducts') {
      return props.t('stock.restockDialog.noProductsInSystem');
    }
    if (props.productPicker.emptyReason === 'noVisibleProducts') {
      return props.t('stock.restockDialog.noProductsToShow');
    }

    return isSearchActive
      ? props.t('common.dataTable.criteriaEmptyDescription')
      : props.t('stock.restockDialog.noProducts');
  };

  return (
    <Combobox
      open={props.productPicker.isOpen}
      onOpenChange={props.productPicker.handleOpenChange}
      items={props.productPicker.filteredItems}
      selectedValues={props.productPicker.selectedIds}
      onItemSelect={props.productPicker.handleSelect}
      closeOnSelect={false}
      getItemValue={(item) => item.id}
      getItemLabel={(item) => item.name}
      getItemDisabled={(item) => {
        if (props.productPicker.selectedIds.has(item.id)) {
          return false;
        }

        return Math.max(0, Math.floor(Number(item.quantity ?? 0))) < 1;
      }}
      filterItems={false}
      isLoading={props.productPicker.isLoading}
      loadingLabel={props.t('common.loading')}
      emptyLabel={getEmptyTitle(false)}
      noResultsLabel={getEmptyTitle(true)}
      align="end"
      sideOffset={8}
      matchTriggerWidth={false}
      contentClassName="w-80"
      listClassName="max-h-64"
      motionKey="stock-items-product-picker-highlight"
      search={{
        value: props.productPicker.searchQuery,
        onValueChange: props.productPicker.setSearchQuery,
        placeholder: `${props.t('stock.restockDialog.searchPlaceholder')}\u2026`,
        isLoading: props.productPicker.isFetching,
        autoFocus: true
      }}
      renderTrigger={() => (
        <Button
          type="button"
          variant="outline"
          size="lgTall"
          className="gap-1.5 shrink-0"
        >
          {props.t('common.add')}
        </Button>
      )}
      renderEmpty={({ isSearchActive }) => (
        <div className="flex items-center justify-center py-6">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CubeIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>{getEmptyTitle(isSearchActive)}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        </div>
      )}
      renderOption={(item, ctx) => {
        const isSelected = props.productPicker.selectedIds.has(item.id);
        const availableQuantity = Math.max(
          0,
          Math.floor(Number(item.quantity ?? 0))
        );
        const canToggleSelection = isSelected || availableQuantity > 0;

        return (
          <>
            <ProductImage name={item.name} imageUrl={item.imageUrl} size="md" />
            <TruncateText
              as="p"
              className="min-w-0 flex-1 text-start text-sm font-medium text-text-primary"
            >
              {item.name}
            </TruncateText>
            {!canToggleSelection ? (
              <span className="ms-auto text-xs text-text-tertiary">
                {props.t('stock.status.out_of_stock')}
              </span>
            ) : (
              ctx.selected && (
                <CheckIcon
                  className="size-4 shrink-0 text-primary ms-auto"
                  weight="bold"
                />
              )
            )}
          </>
        );
      }}
    />
  );
}
