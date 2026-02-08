import { Command } from 'cmdk';

import { ContentSection } from './content-section/content-section';
import { FooterSection } from './footer-section';
import { HeaderSection } from './header-section';
import { CommandPaletteLayout } from './layout';
import { useCommandPalette } from '@/hooks/core/command-palette';

function CommandPaletteContent() {
  const commandPalette = useCommandPalette();

  return (
    <Command
      filter={() => 1}
      loop
      className="flex w-full flex-col"
      value={commandPalette.selectedId}
      onValueChange={commandPalette.setSelectedId}
      onKeyDown={commandPalette.onKeyDown}
    >
      <HeaderSection commandPalette={commandPalette} />
      <ContentSection commandPalette={commandPalette} />
      <FooterSection
        isFetching={
          commandPalette.isFetchingVisibleResults ||
          commandPalette.isFetchingNextPage
        }
        canGoBack={commandPalette.canGoBack}
        canOpenSubLevel={commandPalette.canOpenSubLevel}
        drillInKey={commandPalette.drillInKey}
        backKey={commandPalette.backKey}
      />
    </Command>
  );
}

export function CommandPalette() {
  return (
    <CommandPaletteLayout>
      <CommandPaletteContent />
    </CommandPaletteLayout>
  );
}
