import { useCallback, useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { TruncateText } from '@/components/common/truncate-text';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { useDirection } from '@/hooks/common/use-direction';

interface ItemRowProps {
  itemRow: {
    item: CommandPaletteItem;
    label: string;
    onSelect: () => void;
    onPointerMove?: () => void;
  };
}

export function ItemRow(props: ItemRowProps) {
  const direction = useDirection();
  const { itemRow } = props;
  const Icon = itemRow.item.icon;
  const ChevronIcon = direction === 'rtl' ? CaretLeftIcon : CaretRightIcon;
  const prefetchedRef = useRef(false);

  const handlePointerMove = useCallback(() => {
    itemRow.onPointerMove?.();
    if (!prefetchedRef.current && itemRow.item.onPrefetch) {
      prefetchedRef.current = true;
      itemRow.item.onPrefetch();
    }
  }, [itemRow]);

  return (
    <Command.Item
      value={itemRow.item.id}
      onSelect={itemRow.onSelect}
      onPointerMove={handlePointerMove}
      className="group flex items-center justify-between gap-x-3 rounded-lg px-3 py-3 text-md font-medium border border-transparent cursor-pointer data-[selected=true]:bg-secondary data-[selected=true]:border-[#0000000d]"
    >
      <span className="flex items-center gap-x-3 min-w-0">
        <span className="flex shrink-0">
          <Icon
            className="size-5 text-text-secondary group-data-[selected=true]:text-secondary-foreground"
            weight="duotone"
          />
        </span>
        <TruncateText className="text-text-secondary group-data-[selected=true]:text-secondary-foreground">
          {itemRow.label}
        </TruncateText>
      </span>
      {itemRow.item.onOpenSubLevel && (
        <span className="hidden md:flex shrink-0 text-text-tertiary group-data-[selected=true]:text-secondary-foreground">
          <ChevronIcon className="size-4.5" weight="bold" />
        </span>
      )}
    </Command.Item>
  );
}
