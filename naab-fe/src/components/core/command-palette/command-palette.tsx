import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { Command, useCommandState } from 'cmdk';
import { ContentSection } from '@/components/core/command-palette/content-section/content-section';
import { FooterSection } from '@/components/core/command-palette/footer-section';
import { HeaderSection } from '@/components/core/command-palette/header-section';
import { CommandPaletteLayout } from '@/components/core/command-palette/layout';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useCommandPalette } from '@/hooks/core/command-palette';

const MOBILE_NO_SELECTION_VALUE = '__mobile-no-selection__';
const ENABLED_COMMAND_ITEM_SELECTOR = '[cmdk-item]:not([aria-disabled="true"])';

function getCommandItemSelector(value: string): string {
  const escaped =
    typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(value)
      : value.replace(/["\\]/g, '\\$&');

  return `[cmdk-item][data-value="${escaped}"]`;
}

function dispatchCommandItemIntent(item: HTMLElement) {
  const event =
    typeof PointerEvent === 'function'
      ? new PointerEvent('pointermove', { bubbles: true })
      : new Event('pointermove', { bubbles: true });

  item.dispatchEvent(event);
}

function CommandPaletteSelectionBridge(props: {
  commandPalette: ReturnType<typeof useCommandPalette>;
}) {
  const selectedValue = useCommandState((state) => state.value);
  const { onSelectedIdChange, onSelectedItemIntent } = props.commandPalette;
  const selectedId = selectedValue || undefined;

  useLayoutEffect(() => {
    onSelectedIdChange(selectedId);
  }, [onSelectedIdChange, selectedId]);

  useEffect(() => {
    onSelectedItemIntent(selectedId);
  }, [onSelectedItemIntent, selectedId]);

  return null;
}

function CommandPaletteSelectionRestorer(props: {
  disabled: boolean;
  restoreKey: number;
  rootRef: RefObject<HTMLDivElement | null>;
  selectedId?: string;
}) {
  useLayoutEffect(() => {
    if (props.disabled || props.restoreKey === 0) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      const root = props.rootRef.current;
      if (!root) {
        return;
      }

      const preferredItem = props.selectedId
        ? root.querySelector<HTMLElement>(
            getCommandItemSelector(props.selectedId)
          )
        : null;
      const item =
        preferredItem && preferredItem.getAttribute('aria-disabled') !== 'true'
          ? preferredItem
          : root.querySelector<HTMLElement>(ENABLED_COMMAND_ITEM_SELECTOR);

      if (
        item &&
        item.getAttribute('aria-selected') !== 'true' &&
        item.getAttribute('data-selected') !== 'true'
      ) {
        dispatchCommandItemIntent(item);
      }
    });

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [props.disabled, props.restoreKey, props.rootRef, props.selectedId]);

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
        <CommandPaletteSelectionRestorer
          disabled={isMobile}
          restoreKey={commandPalette.selectionRestoreKey}
          rootRef={commandRootRef}
          selectedId={commandPalette.selectionRestoreSelectedId}
        />
        <CommandPaletteSelectionBridge commandPalette={commandPalette} />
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
