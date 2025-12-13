import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/components/ui/input';
import type { CommandPaletteHook } from '@/hooks/core/command-palette';

interface HeaderSectionProps {
  commandPalette: CommandPaletteHook;
}

export function HeaderSection(props: HeaderSectionProps) {
  const translation = useTranslation();

  return (
    <Input
      size="3xl"
      className="w-full justify-start rounded-none rounded-t-xl border-0 border-b border-border-default hover:border-border-default focus-within:border-border-default shadow-none px-5"
      placeholder={translation.t('commandPalette.searchPlaceholder')}
      value={props.commandPalette.query}
      onChange={(event) => props.commandPalette.setQuery(event.target.value)}
      autoFocus
      spellCheck={false}
      autoComplete="off"
      prefixIcon={<MagnifyingGlassIcon className="size-5" weight="regular" />}
      aria-label={translation.t('commandPalette.searchPlaceholder')}
    />
  );
}
