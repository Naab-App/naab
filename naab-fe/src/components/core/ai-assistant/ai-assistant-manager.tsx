import { useEffect, useState } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { AiAssistantFab } from '@/components/core/ai-assistant/ai-assistant-fab';
import { AiAssistantPanel } from '@/components/core/ai-assistant/ai-assistant-panel';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useAiAssistant } from '@/hooks/core/ai-assistant';
import { useHasConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';

const UNMOUNT_AFTER_CLOSE_MS = 240;

export function AiAssistantManager() {
  const aiAssistant = useAiAssistant();
  const [shouldMountPanel, setShouldMountPanel] = useState(aiAssistant.isOpen);
  const { isMobile } = useBreakpoint();
  const hasConnectionIssue = useHasConnectionIssue();
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const areToggleShortcutsEnabled =
    aiAssistant.isVisible &&
    !isMobile &&
    !hasConnectionIssue &&
    !isCommandPaletteOpen;

  useHotkey(
    { key: 'J', ctrl: true },
    () => {
      useDialogsStore.getState().close('keyboardShortcuts');
      aiAssistant.toggle();
    },
    {
      enabled: areToggleShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: false
    }
  );

  useHotkey(
    'Escape',
    (event: KeyboardEvent) => {
      if (!aiAssistant.isOpen) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      aiAssistant.close();
    },
    {
      enabled: aiAssistant.isOpen,
      preventDefault: true,
      stopPropagation: true,
      requireReset: false,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  useEffect(() => {
    if (aiAssistant.isOpen) {
      setShouldMountPanel(true);

      return;
    }

    if (!shouldMountPanel) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setShouldMountPanel(false);
    }, UNMOUNT_AFTER_CLOSE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [aiAssistant.isOpen, shouldMountPanel]);

  useEffect(() => {
    if (!aiAssistant.isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }

      if (propsContainsNode(aiAssistant.panelRef.current, target)) {
        return;
      }

      if (propsContainsNode(aiAssistant.fabRef.current, target)) {
        return;
      }

      if (
        target instanceof Element &&
        target.closest('[data-dms-floating-overlay]')
      ) {
        return;
      }

      aiAssistant.close();
    };

    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [aiAssistant.isOpen, aiAssistant.close]);

  if (!aiAssistant.isVisible) {
    return null;
  }

  return (
    <div
      ref={aiAssistant.fabRef}
      className={cn(
        'pointer-events-none hidden md:block xl:fixed end-4 z-50',
        aiAssistant.isTablePage ? 'bottom-[calc(1rem+73px)]' : 'bottom-4'
      )}
    >
      <div className="pointer-events-auto relative size-12">
        <AiAssistantFab aiAssistant={aiAssistant} />
        {shouldMountPanel && <AiAssistantPanel aiAssistant={aiAssistant} />}
      </div>
    </div>
  );
}

function propsContainsNode(
  container: HTMLElement | null,
  target: Node
): boolean {
  return container?.contains(target) ?? false;
}
