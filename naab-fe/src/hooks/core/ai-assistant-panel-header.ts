import {
  type MouseEvent as ReactMouseEvent,
  useCallback,
  useState
} from 'react';
import { useTranslation } from 'react-i18next';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import type { AiAssistantPanelExpandGestureResult } from '@/hooks/core/ai-assistant-panel-expand-gesture';

export interface AiAssistantThreadSummary {
  id: string;
  title: string;
}

export function useAiAssistantPanelHeader(
  aiAssistant: AiAssistantResult,
  expandGesture: AiAssistantPanelExpandGestureResult
) {
  const { t } = useTranslation();
  const [isThreadPickerOpen, setIsThreadPickerOpen] = useState(false);
  const threads: AiAssistantThreadSummary[] = [];

  const handleThreadPickerOpenChange = useCallback((open: boolean) => {
    setIsThreadPickerOpen(open);
  }, []);

  const handleSelectThread = useCallback((_threadId: string) => {
    setIsThreadPickerOpen(false);
  }, []);

  const handleHeaderClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (expandGesture.consumeHeaderClickSuppression()) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      if (target.closest('[data-ai-assistant-header-control]')) {
        return;
      }
      if (target.closest('[data-dms-floating-overlay]')) {
        return;
      }
      aiAssistant.close();
    },
    [aiAssistant.close, expandGesture.consumeHeaderClickSuppression]
  );

  return {
    agentName: t('aiAssistant.title'),
    threads,
    threadsEmptyLabel: t('aiAssistant.threads.empty'),
    isThreadPickerOpen,
    isExpanded: aiAssistant.isExpanded,
    isDragging: expandGesture.isDragging,
    handleThreadPickerOpenChange,
    handleSelectThread,
    handleHeaderClick,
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
