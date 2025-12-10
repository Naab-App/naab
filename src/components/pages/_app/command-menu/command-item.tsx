import type { CommandAction } from '@/@types/pages/_app/command-menu';
import { Command } from 'cmdk';

interface CommandItemProps {
  action: CommandAction;
  onSelect: (value: string) => void;
}

export function CommandItem(props: CommandItemProps) {
  return (
    <Command.Item
      value={props.action.value}
      onSelect={props.onSelect}
      className="group grid cursor-pointer grid-cols-[auto_1fr] items-center gap-4 rounded-xl border border-transparent px-3 py-2.5 transition-all duration-200 data-[selected=true]:border-secondary-foreground/10 data-[selected=true]:bg-secondary/60"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-background-elevated text-text-tertiary transition-all duration-200 group-data-[selected=true]:bg-white group-data-[selected=true]:text-primary group-data-[selected=true]:shadow-xs">
        <props.action.icon
          className="size-5 transition-transform duration-200 group-data-[selected=true]:scale-110"
          weight="duotone"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="font-semibold text-text-primary transition-colors group-data-[selected=true]:text-secondary-foreground">
          {props.action.label}
        </div>
        {props.action.description ? (
          <p className="line-clamp-1 text-xs text-text-tertiary transition-colors group-data-[selected=true]:text-text-secondary">
            {props.action.description}
          </p>
        ) : null}
      </div>
    </Command.Item>
  );
}
