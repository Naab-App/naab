import { useMemo } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { ProductPickerItem } from '@/components/dialogts/common/restock-dialog/product-picker-item';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useProductPicker } from '@/hooks/pages/_app/stock/product-picker';
import type { RestockDialogHook } from '@/hooks/pages/_app/stock/restock-dialog';

interface ProductPickerProps {
  restockDialog: RestockDialogHook;
}

export function ProductPicker(props: ProductPickerProps) {
  const { t } = useTranslation();
  const { restockDialog } = props;
  const selectedIds = useMemo(
    () => new Set(restockDialog.itemsMap.keys()),
    [restockDialog.itemsMap]
  );
  const productPicker = useProductPicker({
    branchId: restockDialog.selectedBranchId,
    selectedIds,
    onSelect: restockDialog.addItem,
    onRemove: restockDialog.removeItem
  });

  return (
    <Popover
      open={productPicker.isOpen}
      onOpenChange={productPicker.handleOpenChange}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!restockDialog.selectedBranchId}
        >
          {t('stock.restockDialog.addProduct')}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="flex max-h-(--radix-popover-content-available-height) w-80 flex-col overflow-hidden p-0"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-border-default px-3 py-2">
          <MagnifyingGlassIcon
            className="size-4 shrink-0 text-text-tertiary"
            weight="regular"
          />
          <input
            ref={productPicker.searchInputRef}
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={productPicker.searchQuery}
            onChange={(e) => productPicker.setSearchQuery(e.target.value)}
            onKeyDown={productPicker.handleKeyDown}
            placeholder={t('stock.restockDialog.searchPlaceholder')}
            className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
            autoFocus
          />
          {productPicker.isFetching && (
            <LoadingSpinner
              removePadding
              className="size-4 shrink-0 text-text-tertiary"
            />
          )}
        </div>
        <div
          ref={productPicker.setScrollElement}
          onWheel={(e) => e.stopPropagation()}
          className="max-h-64 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        >
          {productPicker.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
              <LoadingSpinner removePadding className="size-4" />
              <span>{t('common.loading')}</span>
            </div>
          ) : productPicker.filteredItems.length === 0 ? (
            <div className="py-6 text-center text-sm text-text-secondary">
              {productPicker.searchQuery
                ? t('common.dataTable.criteriaEmptyDescription')
                : t('stock.restockDialog.noProducts')}
            </div>
          ) : (
            <>
              <div
                className="relative w-full"
                style={{
                  height: `${productPicker.virtualizer.getTotalSize()}px`
                }}
              >
                {productPicker.virtualizer
                  .getVirtualItems()
                  .map((virtualItem) => {
                    const item = productPicker.filteredItems[virtualItem.index];

                    return (
                      <ProductPickerItem
                        key={item.id}
                        productPicker={productPicker}
                        item={item}
                        virtualItem={virtualItem}
                      />
                    );
                  })}
              </div>
              {productPicker.isFetchingNextPage && (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                  <LoadingSpinner removePadding className="size-4" />
                  <span>{t('common.loading')}</span>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
