import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Sparkle } from '@phosphor-icons/react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useLocation } from '@tanstack/react-router';
import { AssistantMiniDock } from '@/components/core/ai-assistant/mini-dock';
import { Button } from '@/components/ui/button';
import { useAssistantStore } from '@/stores/ai-assistant/store';
import { cn } from '@/utils/common/cn';

const ASSISTANT_ROUTE_PREFIX = '/assistant';

/**
 * Mounted once globally inside `DeferredLayoutManagers`. Owns:
 *  - The `Mod+J` hotkey to toggle the assistant
 *  - The floating "Ask Naab AI" launcher button (hidden on the fullscreen route)
 *  - The mini-dock / voice-bubble overlay
 */
export function AssistantManager() {
  const isOpen = useAssistantStore((s) => s.isOpen);
  const close = useAssistantStore((s) => s.close);
  const location = useLocation();

  const isFullscreenRoute = location.pathname.startsWith(
    ASSISTANT_ROUTE_PREFIX
  );

  useHotkey(
    'Mod+J',
    (event: KeyboardEvent) => {
      if (event.isComposing) return;
      flushSync(() => {
        const store = useAssistantStore.getState();
        if (store.isOpen) {
          store.close();
        } else {
          store.open({ mode: 'mini' });
        }
      });
    },
    {
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false
    }
  );

  // Close the dock when navigating into the fullscreen route — fullscreen
  // owns the conversation surface there.
  useEffect(() => {
    if (isFullscreenRoute && isOpen) {
      close();
    }
  }, [isFullscreenRoute, isOpen, close]);

  return (
    <>
      {!isFullscreenRoute && !isOpen ? <AssistantLauncherButton /> : null}
      <AssistantMiniDock />
    </>
  );
}

function AssistantLauncherButton() {
  const open = useAssistantStore((s) => s.open);

  return (
    <Button
      type="button"
      onClick={() => open({ mode: 'mini' })}
      className={cn(
        'fixed z-40 bottom-4 inset-e-4 size-12 rounded-full p-0 shadow-xl',
        'bg-primary text-primary-foreground hover:bg-primary-hover'
      )}
      title="Ask Naab AI"
      aria-label="Open Naab AI"
    >
      <Sparkle weight="fill" size={20} />
    </Button>
  );
}
