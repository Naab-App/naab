import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';

import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { TruncateText } from '@/components/common';
import { useDirection } from '@/hooks/common/use-direction';

interface ItemRowProps {
  item: CommandPaletteItem;
  label: string;
  onSelect: () => void;
  onPointerMove?: () => void;
}

export function ItemRow(props: ItemRowProps) {
  const direction = useDirection();
  const Icon = props.item.icon;
  const ChevronIcon = direction === 'rtl' ? CaretLeftIcon : CaretRightIcon;

  return (
    <Command.Item
      value={props.item.id}
      onSelect={props.onSelect}
      onPointerMove={props.onPointerMove}
      className="group flex items-center gap-x-3 rounded-lg px-3 py-3 text-md font-medium border border-transparent cursor-pointer data-[selected=true]:bg-secondary data-[selected=true]:border-[#0000000d]"
    >
      <span className="flex items-center gap-x-3 flex-1 min-w-0">
        <span className="flex shrink-0">
          <Icon
            className="size-5 text-text-secondary group-data-[selected=true]:text-secondary-foreground"
            weight="duotone"
          />
        </span>
        <TruncateText className="text-text-secondary group-data-[selected=true]:text-secondary-foreground">
          {props.label}
        </TruncateText>
      </span>
      {props.item.onOpenSubLevel && (
        <span className="hidden md:flex shrink-0 text-text-tertiary group-data-[selected=true]:text-secondary-foreground">
          <ChevronIcon className="size-4.5" weight="bold" />
        </span>
      )}
    </Command.Item>
  );
}
