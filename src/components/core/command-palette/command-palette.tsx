import { Command } from 'cmdk';
import { ContentSection } from '@/components/core/command-palette/content-section/content-section';
import { FooterSection } from '@/components/core/command-palette/footer-section';
import { HeaderSection } from '@/components/core/command-palette/header-section';
import { CommandPaletteLayout } from '@/components/core/command-palette/layout';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useCommandPalette } from '@/hooks/core/command-palette';

const MOBILE_NO_SELECTION_VALUE = '__mobile-no-selection__';

export function CommandPalette() {
  const commandPalette = useCommandPalette();
  const { isMobile } = useBreakpoint();
  const isDefaultRootView =
    !commandPalette.canGoBack && commandPalette.query.trim().length === 0;

  return (
    <CommandPaletteLayout isDefaultRootView={isDefaultRootView}>
      <Command
        shouldFilter={false}
        loop
        className="flex min-h-0 w-full flex-1 flex-col"
        value={isMobile ? MOBILE_NO_SELECTION_VALUE : commandPalette.selectedId}
        onValueChange={isMobile ? undefined : commandPalette.setSelectedId}
        disablePointerSelection={isMobile}
        onKeyDown={commandPalette.onKeyDown}
      >
        <HeaderSection commandPalette={commandPalette} />
        <ContentSection commandPalette={commandPalette} />
        <FooterSection commandPalette={commandPalette} />
      </Command>
    </CommandPaletteLayout>
  );
}
