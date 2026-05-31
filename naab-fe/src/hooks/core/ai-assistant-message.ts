import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSmoothText, type UIMessage } from '@convex-dev/agent/react';
import type { AiAssistantThinkingRowState } from '@/hooks/core/ai-assistant-thinking-row';

interface ReasoningMessagePart {
  type: 'reasoning';
  text: string;
  state?: 'streaming' | 'done';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isReasoningMessagePart(part: unknown): part is ReasoningMessagePart {
  if (!isRecord(part) || part.type !== 'reasoning') {
    return false;
  }

  return typeof part.text === 'string';
}

export function normalizeReasoningText(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .join('\n');
}

export function extractReasoningTextFromMessage(message: UIMessage): string {
  if (!message.parts || message.parts.length === 0) {
    return '';
  }

  const reasoningText = message.parts
    .filter(isReasoningMessagePart)
    .map((part) => part.text)
    .join('');

  return normalizeReasoningText(reasoningText);
}

export function messageHasReasoning(message: UIMessage): boolean {
  return extractReasoningTextFromMessage(message).trim().length > 0;
}

export function isReasoningPartStreaming(message: UIMessage): boolean {
  if (!message.parts || message.parts.length === 0) {
    return false;
  }

  const hasStreamingReasoningPart = message.parts.some(
    (part) => isReasoningMessagePart(part) && part.state === 'streaming'
  );

  if (hasStreamingReasoningPart) {
    return true;
  }

  return (
    message.status === 'streaming' &&
    messageHasReasoning(message) &&
    message.text.trim().length === 0
  );
}

export function getMessageReasoningPartsSignature(message: UIMessage): string {
  if (!message.parts || message.parts.length === 0) {
    return '';
  }

  return message.parts
    .filter(isReasoningMessagePart)
    .map(
      (part) =>
        `${part.state ?? 'done'}:${normalizeReasoningText(part.text)}`
    )
    .join('|');
}

export function useAiAssistantMessage(message: UIMessage) {
  const isUser = message.role === 'user';
  const reasoningText = useMemo(
    () => extractReasoningTextFromMessage(message),
    [message.parts]
  );
  const hasReasoning = reasoningText.trim().length > 0;
  const isReasoningStreaming = useMemo(
    () => !isUser && isReasoningPartStreaming(message),
    [isUser, message.parts, message.status, message.text]
  );
  const [visibleReasoningText] = useSmoothText(reasoningText, {
    startStreaming: isReasoningStreaming
  });
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setIsExpanded(false);
  }, [message.key]);

  const handleToggleExpanded = useCallback(() => {
    setIsExpanded((current) => !current);
  }, []);

  const [visibleText] = useSmoothText(message.text, {
    startStreaming: message.status === 'streaming'
  });
  const assistantText = visibleText.trim();
  const isAnswerPending =
    !isUser &&
    (message.status === 'pending' || message.status === 'streaming') &&
    assistantText.length === 0;
  const showThinkingRow = !isUser && (hasReasoning || isAnswerPending);
  const showThinkingShimmer = showThinkingRow && assistantText.length === 0;
  const shouldRenderAssistantMessage =
    isUser || assistantText.length > 0 || showThinkingRow;
  const thinkingRow: AiAssistantThinkingRowState = {
    showThinkingRow,
    showThinkingShimmer,
    isExpanded,
    handleToggleExpanded,
    visibleReasoningText: normalizeReasoningText(visibleReasoningText.trim())
  };

  return {
    isUser,
    assistantText,
    hasReasoning,
    isReasoningStreaming,
    showThinkingRow,
    showThinkingShimmer,
    shouldRenderAssistantMessage,
    thinkingRow
  };
}

export type AiAssistantMessageResult = ReturnType<typeof useAiAssistantMessage>;
