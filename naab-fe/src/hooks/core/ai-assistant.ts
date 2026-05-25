import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef
} from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useDirection } from '@/hooks/common/direction';
import { useIsTablePage } from '@/hooks/core/page-mounted';
import { useAiAssistantStore } from '@/stores/ai-assistant';
import { isAppRouteMatch } from '@/utils/core/route-match';

export function useAiAssistant() {
  const direction = useDirection();

  const isOpen = useAiAssistantStore((state) => state.isOpen);

  const isExpanded = useAiAssistantStore((state) => state.isExpanded);

  const draftMessage = useAiAssistantStore((state) => state.draftMessage);

  const open = useAiAssistantStore((state) => state.open);

  const close = useAiAssistantStore((state) => state.close);

  const toggle = useAiAssistantStore((state) => state.toggle);

  const toggleExpanded = useAiAssistantStore((state) => state.toggleExpanded);

  const setDraftMessage = useAiAssistantStore((state) => state.setDraftMessage);

  const panelRef = useRef<HTMLDivElement | null>(null);

  const fabRef = useRef<HTMLDivElement | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isTablePage = useIsTablePage();

  const isAppRoute = useRouterState({
    select: (state) =>
      state.matches.some((match) => isAppRouteMatch(match.routeId))
  });

  const isVisible = isAppRoute;

  const canSend = draftMessage.trim().length > 0;

  const panelOrigin = direction === 'rtl' ? 'bottom left' : 'bottom right';

  const handleFabClick = useCallback(() => {
    toggle();
  }, [toggle]);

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

  return {
    isVisible,

    isTablePage,

    isOpen,

    isExpanded,

    open,

    close: handleClose,

    toggle,

    toggleExpanded,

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
