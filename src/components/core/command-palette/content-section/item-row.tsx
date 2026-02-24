import { memo, useCallback, useMemo } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { TruncateText } from '@/components/common/truncate-text';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { useDirection } from '@/hooks/common/use-direction';

interface ItemRowProps {
  item: CommandPaletteItem;
  label: string;
  onSelectItem: (item: CommandPaletteItem) => void;
  setSelectedId?: (id: string) => void;
}

export const ItemRow = memo(function ItemRow(props: ItemRowProps) {
  const direction = useDirection();
  const { item, label, onSelectItem, setSelectedId } = props;
  const Icon = item.icon;
  const ChevronIcon = direction === 'rtl' ? CaretLeftIcon : CaretRightIcon;

  const handleSelect = useCallback(
    () => onSelectItem(item),
    [onSelectItem, item]
  );

  const handlePointerMove = useMemo(
    () => (setSelectedId ? () => setSelectedId(item.id) : undefined),
    [setSelectedId, item.id]
  );

  return (
    <Command.Item
      value={item.id}
      onSelect={handleSelect}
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
          {label}
        </TruncateText>
      </span>
      {item.onOpenSubLevel && (
        <span className="hidden md:flex shrink-0 text-text-tertiary group-data-[selected=true]:text-secondary-foreground">
          <ChevronIcon className="size-4.5" weight="bold" />
        </span>
      )}
    </Command.Item>
  );
});
