import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { StockItemListItem } from '@/api/stock/types';
import {
  CheckIcon,
  CubeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  SpinnerIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { ProductImage } from '@/components/common/product-image/product-image';
import { QuantityStepper } from '@/components/common/quantity-stepper/quantity-stepper';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Dialog,
  DialogCancelButton,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { useProductPicker } from '@/hooks/pages/_app/stock/product-picker';
import { cn } from '@/utils/common/cn';

interface DraftStockItem extends VisitStockItem {
  assetValue?: number | string;
}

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
  const queryClient = useQueryClient();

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

  useEffect(() => {
    if (!open || !branchId) {
      return;
    }

    void queryClient.prefetchInfiniteQuery(
      api.stock.queryOptions.infiniteList({
        search: undefined,
        branchId,
        excludeOutOfStock: 'true'
      })
    );
  }, [branchId, open, queryClient]);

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
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="md:max-w-[480px] gap-0 p-0 overflow-hidden"
        showCloseButton
      >
        <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-0 pb-3 bg-background-base border-b border-border-subtle md:pt-4 md:bg-background-surface min-w-0 shrink-0">
          <div className="rounded-xl bg-background-base p-2 border shrink-0">
            <CubeIcon size={24} weight="duotone" />
          </div>
          <DialogTitle className="min-w-0 flex-1 overflow-hidden truncate">
            {t('stock.restockDialog.products')}
          </DialogTitle>
        </DialogHeader>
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
          <div className="overflow-y-auto overscroll-contain h-63">
            {filteredItems.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CubeIcon className="size-5" weight="duotone" />
                    </EmptyMedia>
                    <EmptyTitle>
                      {searchQuery
                        ? t('common.dataTable.criteriaEmptyDescription')
                        : t('stock.restockDialog.emptyStateTitle')}
                    </EmptyTitle>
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
        <DialogFooter>
          <DialogCancelButton layout="dialogAction">
            {t('common.close')}
          </DialogCancelButton>
          <Button
            type="button"
            variant="primary"
            size="lgTall"
            layout="dialogAction"
            onClick={handleSave}
          >
            {t('common.saveChanges')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
  const branchStocksQuery = api.stock.hooks.useGetBranchStocks(
    item.stockItemId,
    { enabled: isOpen }
  );
  const availableQuantity = useMemo(() => {
    const branchStock = branchStocksQuery.data?.data.find(
      (stock) => stock.branchId === branchId
    );
    if (!branchStock) {
      return 0;
    }

    return Math.max(0, Math.floor(Number(branchStock.quantity)));
  }, [branchStocksQuery.data?.data, branchId]);
  const maxQuantity = branchStocksQuery.data
    ? Math.max(0, availableQuantity + reservedQuantity)
    : Math.max(item.quantity, reservedQuantity);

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
      <span className="min-w-0 flex-1 text-sm font-medium text-text-primary truncate">
        {item.name}
      </span>
      <QuantityStepper
        size="md"
        value={Math.min(item.quantity, maxQuantity)}
        min={0}
        max={maxQuantity}
        onChange={(quantity) => onChange(item.id, quantity)}
        className="shrink-0"
      />
    </div>
  );
}

function ProductPickerAction(props: {
  productPicker: ReturnType<typeof useProductPicker>;
  t: TFunction;
}) {
  return (
    <Popover
      open={props.productPicker.isOpen}
      onOpenChange={props.productPicker.handleOpenChange}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="lgp"
          className="gap-1.5 shrink-0"
        >
          <PlusIcon className="size-4" weight="bold" aria-hidden="true" />
          {props.t('common.add')}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="flex max-h-(--radix-popover-content-available-height) w-80 flex-col overflow-hidden p-0"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-border-default px-3 py-2.5">
          <MagnifyingGlassIcon
            className="size-4 text-text-tertiary"
            weight="regular"
            aria-hidden="true"
          />
          <input
            ref={props.productPicker.searchInputRef}
            type="text"
            aria-label={props.t('stock.restockDialog.searchPlaceholder')}
            autoComplete="off"
            spellCheck={false}
            value={props.productPicker.searchQuery}
            onChange={(event) =>
              props.productPicker.setSearchQuery(event.target.value)
            }
            onKeyDown={props.productPicker.handleKeyDown}
            placeholder={`${props.t('stock.restockDialog.searchPlaceholder')}\u2026`}
            className="flex-1 bg-transparent text-sm text-text-primary outline-none focus-visible:ring-0 placeholder:text-text-tertiary"
          />
        </div>
        <div
          ref={props.productPicker.setScrollElement}
          onWheel={(e) => e.stopPropagation()}
          className="max-h-64 min-h-0 flex-1 overflow-auto overscroll-contain"
        >
          {props.productPicker.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
              <SpinnerIcon className="size-4 animate-spin" aria-hidden="true" />
              <span>{props.t('common.loading')}</span>
            </div>
          ) : props.productPicker.filteredItems.length === 0 ? (
            <div className="flex items-center justify-center py-6">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CubeIcon className="size-5" weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {props.productPicker.searchQuery
                      ? props.t('common.dataTable.criteriaEmptyDescription')
                      : props.t('stock.restockDialog.noProducts')}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <>
              <div
                className="relative w-full"
                style={{
                  height: `${props.productPicker.virtualizer.getTotalSize()}px`
                }}
              >
                {props.productPicker.virtualizer
                  .getVirtualItems()
                  .map((virtualItem) => {
                    const item =
                      props.productPicker.filteredItems[virtualItem.index];
                    if (!item) return null;
                    const isSelected = props.productPicker.selectedIds.has(
                      item.id
                    );
                    const availableQuantity = Math.max(
                      0,
                      Math.floor(Number(item.quantity ?? 0))
                    );
                    const canToggleSelection =
                      isSelected || availableQuantity > 0;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => props.productPicker.handleSelect(item)}
                        disabled={!canToggleSelection}
                        style={{
                          height: `${virtualItem.size}px`,
                          transform: `translateY(${virtualItem.start}px)`
                        }}
                        className={cn(
                          'absolute inset-x-1 top-0 flex items-center gap-3 rounded-lg px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                          canToggleSelection
                            ? 'cursor-pointer hover:bg-secondary/40'
                            : 'cursor-not-allowed opacity-60'
                        )}
                      >
                        <ProductImage
                          name={item.name}
                          imageUrl={item.imageUrl}
                          size="md"
                        />
                        <TruncateText
                          as="p"
                          className="min-w-0 text-start text-sm font-medium text-text-primary"
                        >
                          {item.name}
                        </TruncateText>
                        {!canToggleSelection ? (
                          <span className="ms-auto text-xs text-text-tertiary">
                            {props.t('stock.status.out_of_stock')}
                          </span>
                        ) : (
                          isSelected && (
                            <CheckIcon
                              className="size-4 shrink-0 text-primary ms-auto"
                              weight="bold"
                              aria-hidden="true"
                            />
                          )
                        )}
                      </button>
                    );
                  })}
              </div>
              {props.productPicker.isFetchingNextPage && (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                  <SpinnerIcon
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>{props.t('common.loading')}</span>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
