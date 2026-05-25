import { useStickToBottomContext } from 'use-stick-to-bottom';
import { useAiAssistantPanelTopFade } from '@/hooks/core/ai-assistant-panel-top-fade';
import { cn } from '@/utils/common/cn';

export function AiAssistantPanelTopFade() {
  const stickToBottomContext = useStickToBottomContext();
  const aiAssistantPanelTopFade =
    useAiAssistantPanelTopFade(stickToBottomContext);

  if (!aiAssistantPanelTopFade.showTopFade) {
    return null;
  }

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 z-10 h-3',
        'bg-linear-to-b from-background-base via-background-base/40 to-transparent'
      )}
    />
  );
}
