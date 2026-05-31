import { useTranslation } from 'react-i18next';
import type { AiAssistantChatResult } from '@/hooks/core/ai-assistant-chat';
import { useAiAssistantEmptyState } from '@/hooks/core/ai-assistant-empty-state';

const CHAT_SWITCH_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const
};
const CHAT_CONTENT_INITIAL = {
  opacity: 0,
  filter: 'blur(3px)'
};
const CHAT_CONTENT_VISIBLE = {
  opacity: 1,
  filter: 'blur(0px)'
};
const CHAT_CONTENT_EXIT = {
  opacity: 0,
  filter: 'blur(3px)'
};
const LOADING_OVERLAY_INITIAL = {
  opacity: 0,
  backdropFilter: 'blur(0px)'
};
const LOADING_OVERLAY_VISIBLE = {
  opacity: 1,
  backdropFilter: 'blur(5px)'
};
const LOADING_OVERLAY_EXIT = {
  opacity: 0,
  backdropFilter: 'blur(0px)'
};
const LOADING_SPINNER_INITIAL = {
  opacity: 0,
  scale: 0.9,
  filter: 'blur(4px)'
};
const LOADING_SPINNER_VISIBLE = {
  opacity: 1,
  scale: 1,
  filter: 'blur(0px)'
};
const LOADING_SPINNER_EXIT = {
  opacity: 0,
  scale: 0.96,
  filter: 'blur(2px)'
};

export function useAiAssistantPanelBody(
  aiAssistantChat: AiAssistantChatResult
) {
  const { t } = useTranslation();
  const aiAssistantEmptyState = useAiAssistantEmptyState();

  return {
    aiAssistantChat,
    aiAssistantEmptyState,
    loadMoreLabel: t('aiAssistant.messages.loadMore'),
    chatSwitchTransition: CHAT_SWITCH_TRANSITION,
    chatContentInitial: CHAT_CONTENT_INITIAL,
    chatContentVisible: CHAT_CONTENT_VISIBLE,
    chatContentExit: CHAT_CONTENT_EXIT,
    loadingOverlayInitial: LOADING_OVERLAY_INITIAL,
    loadingOverlayVisible: LOADING_OVERLAY_VISIBLE,
    loadingOverlayExit: LOADING_OVERLAY_EXIT,
    loadingSpinnerInitial: LOADING_SPINNER_INITIAL,
    loadingSpinnerVisible: LOADING_SPINNER_VISIBLE,
    loadingSpinnerExit: LOADING_SPINNER_EXIT
  };
}

export type AiAssistantPanelBodyResult = ReturnType<
  typeof useAiAssistantPanelBody
>;
