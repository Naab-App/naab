import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { Command, useCommandState } from 'cmdk';
import { ContentSection } from '@/components/core/command-palette/content-section/content-section';
import { FooterSection } from '@/components/core/command-palette/footer-section';
import { HeaderSection } from '@/components/core/command-palette/header-section';
import { CommandPaletteLayout } from '@/components/core/command-palette/layout';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import {
  type CommandPaletteHook,
  useCommandPalette
} from '@/hooks/core/command-palette';

const MOBILE_NO_SELECTION_VALUE = '__mobile-no-selection__';
const ENABLED_COMMAND_ITEM_SELECTOR =
  '[cmdk-item]:not([aria-disabled="true"])';

function dispatchCommandItemIntent(item: HTMLElement) {
  item.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
}

function CommandPaletteCmdkSync(props: {
  commandPalette: CommandPaletteHook;
  commandRootRef: RefObject<HTMLDivElement | null>;
  selectionRestoreDisabled: boolean;
}) {
  const selectedId = useCommandState((state) => state.value) || undefined;

  useLayoutEffect(() => {
    props.commandPalette.onSelectedIdChange(selectedId);
  }, [props.commandPalette.onSelectedIdChange, selectedId]);

  useEffect(() => {
    props.commandPalette.onSelectedItemIntent(selectedId);
  }, [props.commandPalette.onSelectedItemIntent, selectedId]);

  useLayoutEffect(() => {
    const restoreKey = props.commandPalette.selectionRestoreKey;
    const restoreSelectedId = props.commandPalette.selectionRestoreSelectedId;

    if (props.selectionRestoreDisabled || restoreKey === 0) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const root = props.commandRootRef.current;
      if (!root) {
        return;
      }

      const preferred =
        restoreSelectedId &&
        root.querySelector<HTMLElement>(
          `[cmdk-item][data-value="${CSS.escape(restoreSelectedId)}"]`
        );
      const item =
        preferred && preferred.getAttribute('aria-disabled') !== 'true'
          ? preferred
          : root.querySelector<HTMLElement>(ENABLED_COMMAND_ITEM_SELECTOR);

      if (
        item &&
        item.getAttribute('aria-selected') !== 'true' &&
        item.getAttribute('data-selected') !== 'true'
      ) {
        dispatchCommandItemIntent(item);
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [
    props.commandPalette.selectionRestoreKey,
    props.commandPalette.selectionRestoreSelectedId,
    props.commandRootRef,
    props.selectionRestoreDisabled
  ]);

  return null;
}

export function CommandPalette() {
  const commandPalette = useCommandPalette();
  const { isMobile } = useBreakpoint();
  const commandRootRef = useRef<HTMLDivElement | null>(null);
  const isDefaultRootView =
    !commandPalette.canGoBack && commandPalette.query.trim().length === 0;

  return (
    <CommandPaletteLayout isDefaultRootView={isDefaultRootView}>
      <Command
        ref={commandRootRef}
        shouldFilter={false}
        loop
        className="flex min-h-0 w-full flex-1 flex-col"
        value={isMobile ? MOBILE_NO_SELECTION_VALUE : undefined}
        disablePointerSelection={isMobile}
        onKeyDown={commandPalette.onKeyDown}
      >
        <CommandPaletteCmdkSync
          commandPalette={commandPalette}
          commandRootRef={commandRootRef}
          selectionRestoreDisabled={isMobile}
        />
        <HeaderSection
          query={commandPalette.query}
          onQueryChange={commandPalette.setQuery}
        />
        <ContentSection commandPalette={commandPalette} />
        <FooterSection
          backKey={commandPalette.backKey}
          canGoBack={commandPalette.canGoBack}
          drillInKey={commandPalette.drillInKey}
          isFetchingNextPage={commandPalette.isFetchingNextPage}
          isFetchingVisibleResults={commandPalette.isFetchingVisibleResults}
          subLevelItemIds={commandPalette.subLevelItemIds}
        />
      </Command>
    </CommandPaletteLayout>
  );
}
