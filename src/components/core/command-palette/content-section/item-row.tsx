import { Command } from 'cmdk';

import type { CommandPaletteItem } from '@/constants/core/command-palette';

interface ItemRowProps {
  item: CommandPaletteItem;
  label: string;
  onSelect: () => void;
}

export function ItemRow(props: ItemRowProps) {
  const Icon = props.item.icon;

  return (
    <Command.Item
      value={props.item.id}
      onSelect={props.onSelect}
      className="group flex items-center gap-x-3 rounded-lg px-3 py-3 text-md font-medium border-1 border-transparent cursor-pointer data-[selected=true]:bg-secondary data-[selected=true]:border-[#0000000d]"
    >
      <span className="flex items-center gap-x-3 flex-1 min-w-0">
        <span className="flex shrink-0">
          <Icon
            className="size-5 text-text-secondary group-data-[selected=true]:text-secondary-foreground"
            weight="duotone"
          />
        </span>
        <span className="truncate text-text-secondary group-data-[selected=true]:text-secondary-foreground">
          {props.label}
        </span>
      </span>
    </Command.Item>
  );
}
