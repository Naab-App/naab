import type { AiAssistantPanelInputResult } from '@/hooks/core/ai-assistant-panel-input';
import { cn } from '@/utils/common/cn';

interface AiAssistantCreditsRingProps {
  aiAssistantPanelInput: AiAssistantPanelInputResult;
}

const RING_SIZE = 20;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = 8;
const RING_PATH_LENGTH = 100;

export function AiAssistantCreditsRing(props: AiAssistantCreditsRingProps) {
  const remainingPathLength = props.aiAssistantPanelInput.isCreditsExhausted
    ? 0
    : props.aiAssistantPanelInput.creditRemainingPercent * RING_PATH_LENGTH;

  return (
    <span className="ai-assistant-credits-ring inline-flex size-8 shrink-0 cursor-default items-center justify-center rounded-full opacity-30 transition-opacity duration-200 ease-out hover:opacity-100">
      {props.aiAssistantPanelInput.creditTooltipLabel ? (
        <span className="ai-assistant-credits-ring-label">
          {props.aiAssistantPanelInput.creditTooltipLabel}
        </span>
      ) : null}
      <svg
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        className="block size-5 -rotate-90 overflow-visible"
      >
        <circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          className="text-border-default"
        />
        <circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          fill="none"
          pathLength={RING_PATH_LENGTH}
          stroke="currentColor"
          strokeDasharray={`${remainingPathLength} ${RING_PATH_LENGTH}`}
          strokeLinecap={remainingPathLength > 0 ? 'round' : 'butt'}
          strokeWidth="2.5"
          className={cn(
            'transition-[stroke-dasharray,color] duration-300 ease-out',
            props.aiAssistantPanelInput.isCreditsLoading &&
              'text-text-tertiary/50',
            props.aiAssistantPanelInput.isCreditsExhausted &&
              'text-text-tertiary/40',
            !props.aiAssistantPanelInput.isCreditsLoading &&
              !props.aiAssistantPanelInput.isCreditsExhausted &&
              'text-text-secondary'
          )}
        />
      </svg>
    </span>
  );
}
