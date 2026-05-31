import { useTranslation } from 'react-i18next';
import type { AiAssistantThinkingRowState } from '@/hooks/core/ai-assistant-thinking-row';
import { cn } from '@/utils/common/cn';

const CARET_TRANSITION_CLASS =
  'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

export function useAiAssistantMessageThinking(
  thinkingRow: AiAssistantThinkingRowState
) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';

  const toggleLabel = thinkingRow.isExpanded
    ? t('aiAssistant.thinkingDetails.hide')
    : t('aiAssistant.thinkingDetails.show');
  const thinkingLabel = t('aiAssistant.thinking');
  const caretClassName = cn(
    'size-3.5 shrink-0 origin-center text-text-secondary',
    CARET_TRANSITION_CLASS,
    thinkingRow.isExpanded
      ? 'rotate-0'
      : isRtl
        ? 'rotate-90'
        : '-rotate-90'
  );

  return {
    thinkingRow,
    toggleLabel,
    thinkingLabel,
    caretClassName
  };
}

export type AiAssistantMessageThinkingResult = ReturnType<
  typeof useAiAssistantMessageThinking
>;
