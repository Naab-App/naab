import { Command } from 'cmdk';
import { ContentSection } from '@/components/core/command-palette/content-section/content-section';
import { FooterSection } from '@/components/core/command-palette/footer-section';
import { HeaderSection } from '@/components/core/command-palette/header-section';
import { CommandPaletteLayout } from '@/components/core/command-palette/layout';
import { useCommandPalette } from '@/hooks/core/command-palette';

export function CommandPalette() {
  const commandPalette = useCommandPalette();

  return (
    <CommandPaletteLayout>
      <Command
        filter={() => 1}
        loop
        className="flex min-h-0 w-full flex-1 flex-col"
        value={commandPalette.selectedId}
        onValueChange={commandPalette.setSelectedId}
        onKeyDown={commandPalette.onKeyDown}
      >
        <HeaderSection commandPalette={commandPalette} />
        <ContentSection commandPalette={commandPalette} />
        <FooterSection commandPalette={commandPalette} />
      </Command>
    </CommandPaletteLayout>
  );
}
