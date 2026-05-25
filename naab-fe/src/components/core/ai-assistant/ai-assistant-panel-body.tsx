import { useTranslation } from 'react-i18next';
import { AiAssistantEmptyState } from '@/components/core/ai-assistant/ai-assistant-empty-state';
import { AiAssistantMessage } from '@/components/core/ai-assistant/ai-assistant-message';
import { AiAssistantPanelTopFade } from '@/components/core/ai-assistant/ai-assistant-panel-top-fade';
import { AiAssistantThinking } from '@/components/core/ai-assistant/ai-assistant-thinking';
import {
  ChatContainerContent,
  ChatContainerRoot,
  ChatContainerScrollAnchor
} from '@/components/ui/chat-container';
import type { AiAssistantChatResult } from '@/hooks/core/ai-assistant-chat';
import { useAiAssistantEmptyState } from '@/hooks/core/ai-assistant-empty-state';

interface AiAssistantPanelBodyProps {
  aiAssistantChat: AiAssistantChatResult;
}

export function AiAssistantPanelBody(props: AiAssistantPanelBodyProps) {
  const { t } = useTranslation();
  const aiAssistantEmptyState = useAiAssistantEmptyState();

  if (props.aiAssistantChat.isLoadingInitialMessages) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-5">
        <p className="text-sm text-text-secondary">
          {t('aiAssistant.messages.loading')}
        </p>
      </div>
    );
  }

  if (!props.aiAssistantChat.hasMessages) {
    return (
      <AiAssistantEmptyState aiAssistantEmptyState={aiAssistantEmptyState} />
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatContainerRoot className="relative h-full min-h-0">
        <ChatContainerContent className="flex flex-col gap-4 px-4 pt-2 pb-3">
          {props.aiAssistantChat.status === 'CanLoadMore' && (
            <button
              type="button"
              className="self-center rounded-lg px-3 py-1.5 text-xs text-text-secondary transition-colors hover:bg-background-elevated hover:text-text-primary"
              onClick={() => props.aiAssistantChat.loadMore(10)}
            >
              {t('aiAssistant.messages.loadMore')}
            </button>
          )}
          {props.aiAssistantChat.messages.map((message) => (
            <AiAssistantMessage key={message.key} message={message} />
          ))}
          {props.aiAssistantChat.isAwaitingAssistant && <AiAssistantThinking />}
          <ChatContainerScrollAnchor />
        </ChatContainerContent>
        <AiAssistantPanelTopFade />
      </ChatContainerRoot>
    </div>
  );
}
