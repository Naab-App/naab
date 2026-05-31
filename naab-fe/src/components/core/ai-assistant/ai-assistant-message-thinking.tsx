import type { AiAssistantMessageResult } from '@/hooks/core/ai-assistant-message';
import { AiAssistantThinkingRow } from '@/components/core/ai-assistant/ai-assistant-thinking-row';

interface AiAssistantMessageThinkingProps {
  aiAssistantMessage: AiAssistantMessageResult;
}

export function AiAssistantMessageThinking(
  props: AiAssistantMessageThinkingProps
) {
  return (
    <AiAssistantThinkingRow thinkingRow={props.aiAssistantMessage.thinkingRow} />
  );
}
