import type { AiAssistantEmptyStateResult } from '@/hooks/core/ai-assistant-empty-state';

interface AiAssistantEmptyStateProps {
  aiAssistantEmptyState: AiAssistantEmptyStateResult;
}

export function AiAssistantEmptyState(props: AiAssistantEmptyStateProps) {
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-5">
      <div className="flex flex-col items-center text-center">
        <h2 className="max-w-xs font-heading text-lg text-text-primary">
          {props.aiAssistantEmptyState.title}
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-text-secondary">
          {props.aiAssistantEmptyState.description}
        </p>
      </div>
    </div>
  );
}
