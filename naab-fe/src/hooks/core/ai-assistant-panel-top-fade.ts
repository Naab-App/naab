import type { StickToBottomContext } from 'use-stick-to-bottom';

const SCROLL_FADE_THRESHOLD_PX = 4;

export function useAiAssistantPanelTopFade(context: StickToBottomContext) {
  const showTopFade = context.state.scrollTop > SCROLL_FADE_THRESHOLD_PX;

  return {
    showTopFade
  };
}

export type AiAssistantPanelTopFadeResult = ReturnType<
  typeof useAiAssistantPanelTopFade
>;
