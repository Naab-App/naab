import { AiAssistantThinkingRow } from '@/components/core/ai-assistant/ai-assistant-thinking-row';
import { useAiAssistantPendingThinking } from '@/hooks/core/ai-assistant-thinking-row';

export function AiAssistantThinking() {
  const pendingThinking = useAiAssistantPendingThinking();

  return <AiAssistantThinkingRow thinkingRow={pendingThinking} />;
}
