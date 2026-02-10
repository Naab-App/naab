import { CheckIcon } from '@phosphor-icons/react';

import type { StockItemListItem } from '@/api/stock/types';
import { TruncateText } from '@/components/common';
import { ProductImage } from '@/components/common/product-image';

interface ProductPickerItemProps {
  item: StockItemListItem;
  isHighlighted: boolean;
  isSelected: boolean;
  onSelect: (item: StockItemListItem) => void;
  style: React.CSSProperties;
}

export function ProductPickerItem(props: ProductPickerItemProps) {
  return (
    <button
      type="button"
      onClick={() => props.onSelect(props.item)}
      style={props.style}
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
      {props.isSelected && (
        <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
      )}
    </button>
  );
}
