import { MagnifyingGlassIcon, SpinnerIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { StockItemListItem } from '@/api/stock/types';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useProductPicker } from '@/hooks/pages/_app/stock';

import { ProductPickerItem } from './product-picker-item';

interface ProductPickerProps {
  branchId: string;
  selectedIds: Set<string>;
  onSelect: (item: StockItemListItem) => void;
  onRemove: (id: string) => void;
}

export function ProductPicker(props: ProductPickerProps) {
  const { t } = useTranslation();
  const productPicker = useProductPicker({
    branchId: props.branchId,
    selectedIds: props.selectedIds,
    onSelect: props.onSelect,
    onRemove: props.onRemove
  });

  return (
    <Popover
      open={productPicker.isOpen}
      onOpenChange={productPicker.handleOpenChange}
    >
      <PopoverTrigger asChild>
        <Button variant="primary" size="sm" disabled={!props.branchId}>
          {t('stock.restockDialog.addProduct')}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-80 overflow-hidden p-0"
      >
        <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5">
          <MagnifyingGlassIcon
            className="size-4 text-text-tertiary"
            weight="regular"
          />
          <input
            ref={productPicker.searchInputRef}
            type="text"
            value={productPicker.searchQuery}
            onChange={(e) => productPicker.setSearchQuery(e.target.value)}
            onKeyDown={productPicker.handleKeyDown}
            placeholder={t('stock.restockDialog.searchPlaceholder')}
            className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
          />
        </div>
        <div
          ref={productPicker.setScrollElement}
          onWheel={(e) => e.stopPropagation()}
          className="max-h-64 overflow-auto overscroll-contain"
        >
          {productPicker.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
              <SpinnerIcon className="size-4 animate-spin" />
              <span>{t('common.loading')}</span>
            </div>
          ) : productPicker.filteredItems.length === 0 ? (
            <div className="py-6 text-center text-sm text-text-secondary">
              {t('stock.restockDialog.noProducts')}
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
                        item={item}
                        isHighlighted={
                          virtualItem.index === productPicker.highlightedIndex
                        }
                        isSelected={productPicker.selectedIds.has(item.id)}
                        onSelect={productPicker.handleSelect}
                        style={{
                          height: `${virtualItem.size}px`,
                          transform: `translateY(${virtualItem.start}px)`
                        }}
                      />
                    );
                  })}
              </div>
              {productPicker.isFetchingNextPage && (
                <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                  <SpinnerIcon className="size-4 animate-spin" />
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
