import { useCallback, useMemo, useState } from 'react';
import { api } from '@/lib/convex/api';
import { useQuery } from 'convex/react';
import { useTranslation } from 'react-i18next';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import type { AiAssistantChatResult } from '@/hooks/core/ai-assistant-chat';
import type { AiAssistantPanelExpandGestureResult } from '@/hooks/core/ai-assistant-panel-expand-gesture';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';

export interface AiAssistantThreadSummary {
  id: string;
  title: string;
}

export function useAiAssistantPanelHeader(
  aiAssistant: AiAssistantResult,
  aiAssistantChat: AiAssistantChatResult,
  expandGesture: AiAssistantPanelExpandGestureResult
) {
  const { t } = useTranslation();
  const [isThreadPickerOpen, setIsThreadPickerOpen] = useState(false);
  const currentThreadId = aiAssistantChat.currentThreadId;
  const assistantThreads = useQuery(api.assistant.listThreads);
  const areThreadsLoaded = assistantThreads !== undefined;
  const currentThreadInList = useMemo(() => {
    if (!areThreadsLoaded || !currentThreadId) {
      return null;
    }

    return (
      assistantThreads.find((thread) => thread.threadId === currentThreadId) ??
      null
    );
  }, [areThreadsLoaded, assistantThreads, currentThreadId]);
  const currentThreadTitle = useMemo(() => {
    const title = currentThreadInList?.title?.trim();

    return title && title.length > 0 ? title : null;
  }, [currentThreadInList]);
  const titlePlaceholder = t('aiAssistant.title');
  const headerTitle = currentThreadTitle ?? titlePlaceholder;
  const canAnimateTitleReveal =
    currentThreadId !== null &&
    currentThreadId === aiAssistantChat.lastCreatedThreadId;
  const threads = useMemo<AiAssistantThreadSummary[]>(() => {
    return (assistantThreads ?? []).map((thread) => {
      const title = thread.title?.trim();

      return {
        id: thread.threadId,
        title:
          title && title.length > 0 ? title : t('aiAssistant.threads.untitled')
      };
    });
  }, [assistantThreads, t]);

  const handleThreadPickerOpenChange = useCallback((open: boolean) => {
    setIsThreadPickerOpen(open);
  }, []);

  const handleSelectThread = useCallback(
    (threadId: string) => {
      aiAssistantChat.selectThread(threadId);
      setIsThreadPickerOpen(false);
    },
    [aiAssistantChat]
  );

  const handleStartNewChat = useCallback(() => {
    aiAssistantChat.startNewChat();
    focusAutoFocusTarget(aiAssistant.textareaRef.current, {
      preventScroll: true
    });
  }, [aiAssistant.textareaRef, aiAssistantChat]);

  return {
    headerTitle,
    titlePlaceholder,
    canAnimateTitleReveal,
    threads,
    threadsEmptyLabel: t('aiAssistant.threads.empty'),
    isThreadPickerOpen,
    currentThreadId,
    isExpanded: aiAssistant.isExpanded,
    isDragging: expandGesture.isDragging,
    canStartNewChat: aiAssistantChat.canStartNewChat,
    handleThreadPickerOpenChange,
    handleSelectThread,
    handleStartNewChat,
    handleHeaderPointerDown: expandGesture.handleHeaderPointerDown,
    handleHeaderPointerMove: expandGesture.handleHeaderPointerMove,
    handleHeaderPointerUp: expandGesture.handleHeaderPointerUp,
    handleHeaderPointerCancel: expandGesture.handleHeaderPointerCancel,
    toggleExpanded: aiAssistant.toggleExpanded,
    close: aiAssistant.close
  };
}

export type AiAssistantPanelHeaderResult = ReturnType<
  typeof useAiAssistantPanelHeader
>;
