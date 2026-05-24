import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { TruncateText } from '@/components/common/truncate-text';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { useDirection } from '@/hooks/common/direction';

interface ItemRowProps {
  itemRow: {
    item: CommandPaletteItem;
    label: string;
    onIntent: () => void;
    onSelect: () => void;
  };
}

export function ItemRow(props: ItemRowProps) {
  const direction = useDirection();
  const { item, label, onIntent, onSelect } = props.itemRow;
  const Icon = item.icon;
  const ChevronIcon = direction === 'rtl' ? CaretLeftIcon : CaretRightIcon;

  return (
    <Command.Item
      value={item.id}
      onFocus={onIntent}
      onPointerEnter={onIntent}
      onSelect={onSelect}
      className="group flex cursor-pointer items-center justify-between gap-x-3 rounded-lg border border-transparent px-3 py-3 text-md font-medium data-[selected=true]:border-[#0000000d] data-[selected=true]:bg-secondary"
    >
      <span className="flex min-w-0 items-center gap-x-3">
        <Icon
          className="size-5 shrink-0 text-text-secondary group-data-[selected=true]:text-secondary-foreground"
          weight="duotone"
        />
        <TruncateText className="text-text-secondary group-data-[selected=true]:text-secondary-foreground">
          {label}
        </TruncateText>
      </span>
      {item.onOpenSubLevel ? (
        <ChevronIcon
          className="hidden size-4.5 shrink-0 text-text-tertiary group-data-[selected=true]:text-secondary-foreground md:flex"
          weight="bold"
        />
      ) : null}
    </Command.Item>
  );
}
