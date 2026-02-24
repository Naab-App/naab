import { Command } from 'cmdk';
import { ContentSection } from '@/components/core/command-palette/content-section/content-section';
import { FooterSection } from '@/components/core/command-palette/footer-section';
import { HeaderSection } from '@/components/core/command-palette/header-section';
import { CommandPaletteLayout } from '@/components/core/command-palette/layout';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useCommandPalette } from '@/hooks/core/command-palette';

const MOBILE_NO_SELECTION_VALUE = '__mobile-no-selection__';

export function CommandPalette() {
  const {
    query,
    setQuery,
    groups,
    hasResults,
    selectedId,
    setSelectedId,
    onSelectItem,
    isFetchingVisibleResults,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    canGoBack,
    canOpenSubLevel,
    drillInKey,
    backKey,
    onKeyDown
  } = useCommandPalette();
  const { isMobile } = useBreakpoint();
  const isDefaultRootView =
    !commandPalette.canGoBack && commandPalette.query.trim().length === 0;

  return (
    <CommandPaletteLayout isDefaultRootView={isDefaultRootView}>
      <Command
        filter={() => 1}
        loop
        className="flex min-h-0 w-full flex-1 flex-col"
        value={isMobile ? MOBILE_NO_SELECTION_VALUE : selectedId}
        onValueChange={isMobile ? undefined : setSelectedId}
        disablePointerSelection={isMobile}
        onKeyDown={onKeyDown}
      >
        <HeaderSection query={query} setQuery={setQuery} />
        <ContentSection
          groups={groups}
          hasResults={hasResults}
          isFetchingVisibleResults={isFetchingVisibleResults}
          isFetchingNextPage={isFetchingNextPage}
          hasNextPage={hasNextPage}
          fetchNextPage={fetchNextPage}
          query={query}
          onSelectItem={onSelectItem}
          setSelectedId={setSelectedId}
        />
        <FooterSection
          isFetchingVisibleResults={isFetchingVisibleResults}
          isFetchingNextPage={isFetchingNextPage}
          canOpenSubLevel={canOpenSubLevel}
          canGoBack={canGoBack}
          drillInKey={drillInKey}
          backKey={backKey}
        />
      </Command>
    </CommandPaletteLayout>
  );
}
