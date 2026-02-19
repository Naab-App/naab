import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/utils/common/currency';

interface SidebarCatalogInlinePriceProps {
  price: number;
  onPriceChange: (price: number | null) => void;
}

export function SidebarCatalogInlinePrice(
  props: SidebarCatalogInlinePriceProps
) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(props.price));

  if (isEditing) {
    return (
      <Input
        type="number"
        value={editValue}
        onChange={(event) => setEditValue(event.target.value)}
        onBlur={() => {
          const parsed = Number(editValue);
          if (!Number.isNaN(parsed) && parsed >= 0) {
            props.onPriceChange(parsed);
          }
          setIsEditing(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            (event.target as HTMLInputElement).blur();
          }
          if (event.key === 'Escape') {
            setEditValue(String(props.price));
            setIsEditing(false);
          }
        }}
        className="w-18 h-7 text-xs text-end tabular-nums px-2"
        autoFocus
      />
    );
  }

  return (
    <button
      type="button"
      onMouseDown={() => {
        setEditValue(String(props.price));
        setIsEditing(true);
      }}
      className="text-sm text-text-secondary tabular-nums hover:text-primary transition-colors"
    >
      {formatCurrency(props.price)}
    </button>
  );
}
