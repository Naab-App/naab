import { useCallback, useState } from 'react';

export interface AiAssistantThinkingRowState {
  showThinkingRow: boolean;
  showThinkingShimmer: boolean;
  isExpanded: boolean;
  handleToggleExpanded: () => void;
  visibleReasoningText: string;
}

export function useAiAssistantPendingThinking(): AiAssistantThinkingRowState {
  const [isExpanded, setIsExpanded] = useState(false);
  const handleToggleExpanded = useCallback(() => {
    setIsExpanded((current) => !current);
  }, []);

  return {
    showThinkingRow: true,
    showThinkingShimmer: true,
    isExpanded,
    handleToggleExpanded,
    visibleReasoningText: ''
  };
}
