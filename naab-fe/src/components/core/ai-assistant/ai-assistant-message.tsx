import { useSmoothText, type UIMessage } from '@convex-dev/agent/react';
import { Markdown } from '@/components/ui/markdown';

interface AiAssistantMessageProps {
  message: UIMessage;
}

export function AiAssistantMessage(props: AiAssistantMessageProps) {
  const isUser = props.message.role === 'user';
  const [visibleText] = useSmoothText(props.message.text, {
    startStreaming: props.message.status === 'streaming'
  });

  if (
    !isUser &&
    props.message.status === 'streaming' &&
    visibleText.trim().length === 0
  ) {
    return null;
  }

  if (isUser) {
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
      <div dir="auto" className="max-w-[85%] text-start">
        <Markdown className="ai-message-markdown text-sm leading-relaxed text-text-primary">
          {visibleText || '...'}
        </Markdown>
      </div>
    </div>
  );
}
