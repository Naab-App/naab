import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Command } from 'cmdk';
import { useTranslation } from 'react-i18next';

import type { CommandPaletteHook } from '@/hooks/core/command-palette';

interface HeaderSectionProps {
  commandPalette: CommandPaletteHook;
}

export function HeaderSection(props: HeaderSectionProps) {
  const translation = useTranslation();

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 border-b border-border-default px-5">
        <MagnifyingGlassIcon
          className="size-5 shrink-0 text-text-tertiary"
          weight="regular"
        />
        <Command.Input
          className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-text-tertiary"
          placeholder={translation.t('commandPalette.searchPlaceholder')}
          value={props.commandPalette.query}
          onValueChange={props.commandPalette.setQuery}
          autoFocus
        />
      </div>
      {props.commandPalette.breadcrumb && (
        <div className="px-5 py-2 text-xs text-text-tertiary border-b border-border-default bg-background-surface">
          {props.commandPalette.breadcrumb}
        </div>
      )}
    </div>
  );
}
