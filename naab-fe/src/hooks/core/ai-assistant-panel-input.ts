import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useLayoutEffect
} from 'react';
import {
  AI_ASSISTANT_INPUT_MAX_ROWS,
  AI_ASSISTANT_INPUT_MIN_ROWS
} from '@/constants/core/ai-assistant-panel-input';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import type { AiAssistantChatResult } from '@/hooks/core/ai-assistant-chat';
import { useAiAssistantStore } from '@/stores/ai-assistant';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';

interface TextareaMeasurementCache {
  minHeight: number;
  maxHeight: number;
}

const textareaMeasurementCache = new WeakMap<
  HTMLTextAreaElement,
  TextareaMeasurementCache
>();

interface TextareaSnapshot {
  value: string;
  height: string;
  overflowY: string;
}

function captureTextareaSnapshot(
  textarea: HTMLTextAreaElement
): TextareaSnapshot {
  return {
    value: textarea.value,
    height: textarea.style.height,
    overflowY: textarea.style.overflowY
  };
}

function restoreTextareaSnapshot(
  textarea: HTMLTextAreaElement,
  snapshot: TextareaSnapshot
) {
  textarea.value = snapshot.value;
  textarea.style.height = snapshot.height;
  textarea.style.overflowY = snapshot.overflowY;
}

function measureTextareaHeightForRows(
  textarea: HTMLTextAreaElement,
  rowCount: number
): number {
  const snapshot = captureTextareaSnapshot(textarea);

  textarea.style.height = 'auto';
  textarea.style.overflowY = 'hidden';
  textarea.value =
    rowCount === 1
      ? 'A'
      : Array.from({ length: rowCount }, () => 'A').join('\n');

  const measuredHeight = textarea.scrollHeight;
  restoreTextareaSnapshot(textarea, snapshot);

  return measuredHeight;
}

function getTextareaMeasurementCache(
  textarea: HTMLTextAreaElement
): TextareaMeasurementCache {
  const cached = textareaMeasurementCache.get(textarea);
  if (cached) {
    return cached;
  }

  const measurements = {
    minHeight: measureTextareaHeightForRows(
      textarea,
      AI_ASSISTANT_INPUT_MIN_ROWS
    ),
    maxHeight: measureTextareaHeightForRows(
      textarea,
      AI_ASSISTANT_INPUT_MAX_ROWS
    )
  };

  textareaMeasurementCache.set(textarea, measurements);

  return measurements;
}

function isCaretAtEnd(textarea: HTMLTextAreaElement): boolean {
  return (
    textarea.selectionStart === textarea.value.length &&
    textarea.selectionEnd === textarea.value.length
  );
}

function syncTextareaHeight(
  textarea: HTMLTextAreaElement | null,
  options: { scrollToEnd?: boolean } = {}
) {
  if (!textarea) {
    return;
  }

  const { minHeight, maxHeight } = getTextareaMeasurementCache(textarea);

  textarea.style.height = 'auto';
  textarea.style.overflowY = 'hidden';

  const scrollHeight = textarea.scrollHeight;
  const hasOverflow = scrollHeight > maxHeight;
  const nextHeight = hasOverflow
    ? maxHeight
    : Math.max(scrollHeight, minHeight);

  textarea.style.height = `${nextHeight}px`;
  textarea.style.overflowY = hasOverflow ? 'auto' : 'hidden';

  if (hasOverflow && options.scrollToEnd) {
    textarea.scrollTop = textarea.scrollHeight;
  }
}

export function useAiAssistantPanelInput(
  aiAssistant: AiAssistantResult,
  aiAssistantChat: AiAssistantChatResult
) {
  const shouldAutoFocus = resolveAutoFocus(true);
  const canSend =
    aiAssistant.draftMessage.trim().length > 0 &&
    !aiAssistantChat.isSending &&
    !aiAssistantChat.isResponseInProgress;

  const syncHeight = useCallback(
    (options?: { scrollToEnd?: boolean }) => {
      syncTextareaHeight(aiAssistant.textareaRef.current, options);
    },
    [aiAssistant.textareaRef]
  );

  useLayoutEffect(() => {
    if (!aiAssistant.isOpen) {
      return;
    }

    syncHeight();
    focusAutoFocusTarget(aiAssistant.textareaRef.current, {
      preventScroll: true
    });
  }, [aiAssistant.isOpen, syncHeight]);

  useLayoutEffect(() => {
    if (!aiAssistant.isOpen) {
      return;
    }

    const textarea = aiAssistant.textareaRef.current;
    syncHeight(textarea ? { scrollToEnd: isCaretAtEnd(textarea) } : undefined);
  }, [aiAssistant.draftMessage, aiAssistant.isOpen, syncHeight]);

  const handleTextareaChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      aiAssistant.handleDraftMessageChange(event);
      syncTextareaHeight(event.currentTarget, {
        scrollToEnd: isCaretAtEnd(event.currentTarget)
      });
    },
    [aiAssistant.handleDraftMessageChange]
  );

  useLayoutEffect(() => {
    if (aiAssistant.isOpen) {
      return;
    }

    const textarea = aiAssistant.textareaRef.current;
    if (!textarea) {
      return;
    }

    textareaMeasurementCache.delete(textarea);
    textarea.style.height = '';
    textarea.style.overflowY = '';
  }, [aiAssistant.isOpen, aiAssistant.textareaRef]);

  const setDraftMessage = useAiAssistantStore((state) => state.setDraftMessage);

  const handleSend = useCallback(() => {
    if (!canSend) {
      return;
    }

    const prompt = aiAssistant.draftMessage;
    setDraftMessage('');
    void aiAssistantChat.submit(prompt).then((wasSent) => {
      if (wasSent || useAiAssistantStore.getState().draftMessage.length > 0) {
        return;
      }

      setDraftMessage(prompt);
    });
  }, [aiAssistant.draftMessage, aiAssistantChat, canSend, setDraftMessage]);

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

  const handleStartNewChat = useCallback(() => {
    aiAssistantChat.startNewChat();
    syncHeight();
    focusAutoFocusTarget(aiAssistant.textareaRef.current, {
      preventScroll: true
    });
  }, [aiAssistant.textareaRef, aiAssistantChat, syncHeight]);

  return {
    shouldAutoFocus,
    handleTextareaChange,
    handleSend,
    handleStartNewChat,
    handleTextareaKeyDown,
    canSend,
    canStartNewChat: aiAssistantChat.canStartNewChat
  };
}

export type AiAssistantPanelInputResult = ReturnType<
  typeof useAiAssistantPanelInput
>;
