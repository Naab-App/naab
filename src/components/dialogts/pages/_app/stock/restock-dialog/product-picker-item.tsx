import type { StockItemListItem } from '@/lib/domain-types/stock';
import { CheckIcon } from '@phosphor-icons/react';
import type { VirtualItem } from '@tanstack/react-virtual';
import { ProductImage } from '@/components/common/product-image/product-image';
import { TruncateText } from '@/components/common/truncate-text';
import type { ProductPickerHook } from '@/hooks/pages/_app/stock/product-picker';

interface ProductPickerItemProps {
  productPicker: ProductPickerHook;
  item: StockItemListItem;
  virtualItem: VirtualItem;
}

export function ProductPickerItem(props: ProductPickerItemProps) {
  const isSelected = props.productPicker.selectedIds.has(props.item.id);

  return (
    <button
      type="button"
      onClick={() => props.productPicker.handleSelect(props.item)}
      style={{
        height: `${props.virtualItem.size}px`,
        transform: `translateY(${props.virtualItem.start}px)`
      }}
      className="absolute inset-x-1 top-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-secondary/40"
    >
      <ProductImage
        name={props.item.name}
        imageUrl={props.item.imageUrl}
        size="md"
      />
      <TruncateText
        as="p"
        className="min-w-0 flex-1 text-start text-sm font-medium text-text-primary"
      >
        {props.item.name}
      </TruncateText>
      {isSelected && (
        <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
      )}
    </button>
  );
}
