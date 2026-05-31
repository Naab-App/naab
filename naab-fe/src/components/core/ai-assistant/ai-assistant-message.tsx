import type { UIMessage } from '@convex-dev/agent/react';
import { AiAssistantMessageThinking } from '@/components/core/ai-assistant/ai-assistant-message-thinking';
import { Markdown } from '@/components/ui/markdown';
import { useAiAssistantMessage } from '@/hooks/core/ai-assistant-message';

interface AiAssistantMessageProps {
  message: UIMessage;
}

export function AiAssistantMessage(props: AiAssistantMessageProps) {
  const aiAssistantMessage = useAiAssistantMessage(props.message);

  if (!aiAssistantMessage.shouldRenderAssistantMessage) {
    return null;
  }

  if (aiAssistantMessage.isUser) {
    return (
      <div className="flex w-full justify-end">
        <div
          dir="auto"
          className="max-w-[85%] rounded-2xl bg-[rgba(42,28,0,0.07)] px-3.5 py-2.5 text-sm leading-relaxed text-text-primary"
        >
          <p className="m-0 break-words whitespace-pre-wrap text-start">
            {props.message.text}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full justify-start">
      <div dir="auto" className="flex max-w-[85%] flex-col gap-2 text-start">
        <AiAssistantMessageThinking aiAssistantMessage={aiAssistantMessage} />
        {aiAssistantMessage.assistantText.length > 0 && (
          <Markdown className="ai-message-markdown text-sm leading-relaxed text-text-primary">
            {aiAssistantMessage.assistantText}
          </Markdown>
        )}
      </div>
    </div>
  );
}
