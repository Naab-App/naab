import { AnimatePresence, motion } from 'motion/react';
import { LoadingSpinner } from '@/components/common/loading-spinner';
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
import {
  type AiAssistantPanelBodyResult,
  useAiAssistantPanelBody
} from '@/hooks/core/ai-assistant-panel-body';

interface AiAssistantPanelBodyProps {
  aiAssistantChat: AiAssistantChatResult;
}

interface AiAssistantConversationViewProps {
  aiAssistantPanelBody: AiAssistantPanelBodyResult;
}

function AiAssistantConversationView(props: AiAssistantConversationViewProps) {
  if (!props.aiAssistantPanelBody.aiAssistantChat.hasMessages) {
    return (
      <AiAssistantEmptyState
        aiAssistantEmptyState={props.aiAssistantPanelBody.aiAssistantEmptyState}
      />
    );
  }

  return (
    <ChatContainerRoot className="relative h-full min-h-0">
      <ChatContainerContent className="flex flex-col gap-4 px-4 pt-2 pb-3">
        {props.aiAssistantPanelBody.aiAssistantChat.status ===
          'CanLoadMore' && (
          <button
            type="button"
            className="self-center rounded-lg px-3 py-1.5 text-xs text-text-secondary transition-colors hover:bg-background-elevated hover:text-text-primary"
            onClick={() =>
              props.aiAssistantPanelBody.aiAssistantChat.loadMore(10)
            }
          >
            {props.aiAssistantPanelBody.loadMoreLabel}
          </button>
        )}
        {props.aiAssistantPanelBody.aiAssistantChat.messages.map((message) => (
          <AiAssistantMessage
            key={`${message.order}-${message.stepOrder}`}
            message={message}
          />
        ))}
        {props.aiAssistantPanelBody.aiAssistantChat.isAwaitingAssistant && (
          <AiAssistantThinking />
        )}
        <ChatContainerScrollAnchor />
      </ChatContainerContent>
      <AiAssistantPanelTopFade />
    </ChatContainerRoot>
  );
}

export function AiAssistantPanelBody(props: AiAssistantPanelBodyProps) {
  const aiAssistantPanelBody = useAiAssistantPanelBody(props.aiAssistantChat);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={props.aiAssistantChat.chatViewKey}
          className="absolute inset-0 flex min-h-0 flex-col overflow-hidden"
          initial={aiAssistantPanelBody.chatContentInitial}
          animate={aiAssistantPanelBody.chatContentVisible}
          exit={aiAssistantPanelBody.chatContentExit}
          transition={aiAssistantPanelBody.chatSwitchTransition}
        >
          <AiAssistantConversationView
            aiAssistantPanelBody={aiAssistantPanelBody}
          />
        </motion.div>
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {props.aiAssistantChat.showChatLoadingOverlay && (
          <motion.div
            className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-background-base/40"
            initial={aiAssistantPanelBody.loadingOverlayInitial}
            animate={aiAssistantPanelBody.loadingOverlayVisible}
            exit={aiAssistantPanelBody.loadingOverlayExit}
            transition={aiAssistantPanelBody.chatSwitchTransition}
          >
            <motion.div
              initial={aiAssistantPanelBody.loadingSpinnerInitial}
              animate={aiAssistantPanelBody.loadingSpinnerVisible}
              exit={aiAssistantPanelBody.loadingSpinnerExit}
              transition={aiAssistantPanelBody.chatSwitchTransition}
            >
              <LoadingSpinner size="sm" color="primary" removePadding />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
