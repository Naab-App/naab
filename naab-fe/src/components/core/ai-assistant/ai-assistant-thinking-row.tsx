import { CaretDownIcon } from '@phosphor-icons/react';
import { TextShimmer } from '@/components/ui/text-shimmer';
import type { AiAssistantThinkingRowState } from '@/hooks/core/ai-assistant-thinking-row';
import type { AiAssistantMessageThinkingResult } from '@/hooks/core/ai-assistant-message-thinking';
import { useAiAssistantMessageThinking } from '@/hooks/core/ai-assistant-message-thinking';

interface AiAssistantThinkingRowProps {
  thinkingRow: AiAssistantThinkingRowState;
}

export function AiAssistantThinkingRow(props: AiAssistantThinkingRowProps) {
  const aiAssistantMessageThinking = useAiAssistantMessageThinking(
    props.thinkingRow
  );

  return (
    <AiAssistantThinkingRowView
      aiAssistantMessageThinking={aiAssistantMessageThinking}
    />
  );
}

interface AiAssistantThinkingRowViewProps {
  aiAssistantMessageThinking: AiAssistantMessageThinkingResult;
}

function AiAssistantThinkingRowView(props: AiAssistantThinkingRowViewProps) {
  if (!props.aiAssistantMessageThinking.thinkingRow.showThinkingRow) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="inline-flex min-w-0 cursor-pointer items-center gap-1 p-0 text-start text-sm text-text-secondary transition-colors hover:text-text-primary"
          onClick={
            props.aiAssistantMessageThinking.thinkingRow.handleToggleExpanded
          }
        >
          <TextShimmer
            active={
              props.aiAssistantMessageThinking.thinkingRow.showThinkingShimmer
            }
            reverse
            spread={28}
            duration={2.2}
            className="text-text-secondary"
          >
            {props.aiAssistantMessageThinking.thinkingLabel}
          </TextShimmer>
          <CaretDownIcon
            className={props.aiAssistantMessageThinking.caretClassName}
          />
          <span className="sr-only">
            {props.aiAssistantMessageThinking.toggleLabel}
          </span>
        </button>
      </div>
      {props.aiAssistantMessageThinking.thinkingRow.isExpanded && (
        <div dir="auto" className="text-start">
          <p className="m-0 break-words whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
            {props.aiAssistantMessageThinking.thinkingRow.visibleReasoningText
              .length > 0
              ? props.aiAssistantMessageThinking.thinkingRow
                  .visibleReasoningText
              : props.aiAssistantMessageThinking.thinkingLabel}
          </p>
        </div>
      )}
    </div>
  );
}
