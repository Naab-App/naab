import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef
} from 'react';
import { IS_AI_ASSISTANT_ENABLED } from '@/constants/core/ai-assistant';
import { persistAiAssistantPanelExpanded } from '@/lib/convex/user-preferences-sync';
import { useRouterState } from '@tanstack/react-router';
import { useDirection } from '@/hooks/common/direction';
import { useIsTablePage } from '@/hooks/core/page-mounted';
import { useAiAssistantStore } from '@/stores/ai-assistant';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { isAppRouteMatch } from '@/utils/core/route-match';

export function useAiAssistant() {
  const direction = useDirection();

  const isOpen = useAiAssistantStore((state) => state.isOpen);

  const isExpanded = useAiAssistantStore((state) => state.isExpanded);

  const draftMessage = useAiAssistantStore((state) => state.draftMessage);

  const open = useAiAssistantStore((state) => state.open);

  const close = useAiAssistantStore((state) => state.close);

  const toggle = useAiAssistantStore((state) => state.toggle);

  const setExpanded = useAiAssistantStore((state) => state.setExpanded);

  const aiAssistantPanelExpanded = useUserPreferencesStore(
    (state) => state.appearance.aiAssistantPanelExpanded
  );

  const setDraftMessage = useAiAssistantStore((state) => state.setDraftMessage);

  const panelRef = useRef<HTMLDivElement | null>(null);

  const fabRef = useRef<HTMLDivElement | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isTablePage = useIsTablePage();

  const isAppRoute = useRouterState({
    select: (state) =>
      state.matches.some((match) => isAppRouteMatch(match.routeId))
  });

  const isVisible = isAppRoute && IS_AI_ASSISTANT_ENABLED;

  const canSend = draftMessage.trim().length > 0;

  const panelOrigin = direction === 'rtl' ? 'bottom left' : 'bottom right';

  const handleFabClick = useCallback(() => {
    toggle();
  }, [toggle]);

  const handleToggleExpanded = useCallback(() => {
    const nextExpanded = !useAiAssistantStore.getState().isExpanded;
    setExpanded(nextExpanded);
    persistAiAssistantPanelExpanded(nextExpanded);
  }, [setExpanded]);

  const handleClose = useCallback(() => {
    close();
  }, [close]);

  const handleDraftMessageChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      setDraftMessage(event.target.value);
    },

    [setDraftMessage]
  );

  const handleSend = useCallback(() => {
    if (!canSend) {
      return;
    }

    setDraftMessage('');
  }, [canSend, setDraftMessage]);

  const handleTextareaKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        event.key !== 'Enter' ||
        event.shiftKey ||
        event.nativeEvent.isComposing
      ) {
        return;
      }

      event.preventDefault();

      handleSend();
    },

    [handleSend]
  );

  useEffect(() => {
    if (isAppRoute) {
      return;
    }

    close();
  }, [close, isAppRoute]);

  useEffect(() => {
    if (isOpen) {
      return;
    }

    setExpanded(aiAssistantPanelExpanded);
  }, [aiAssistantPanelExpanded, isOpen, setExpanded]);

  return {
    isVisible,

    isTablePage,

    isOpen,

    isExpanded,

    open,

    close: handleClose,

    toggle,

    toggleExpanded: handleToggleExpanded,

    draftMessage,

    canSend,

    panelOrigin,

    panelRef,

    fabRef,

    textareaRef,

    handleFabClick,

    handleDraftMessageChange,

    handleSend,

    handleTextareaKeyDown
  };
}

export type AiAssistantResult = ReturnType<typeof useAiAssistant>;
