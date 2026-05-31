import { useCallback, useMemo, useState } from 'react';
import { api } from '@/lib/convex/api';
import { getErrorMessage } from '@/lib/errors';
import {
  type UIMessage,
  optimisticallySendMessage,
  useUIMessages
} from '@convex-dev/agent/react';
import { useMutation } from 'convex/react';
import { toast } from 'sonner';
import { useAiAssistantStore } from '@/stores/ai-assistant';

const INITIAL_MESSAGE_COUNT = 30;

function deriveIsAwaitingAssistant(messages: UIMessage[]): boolean {
  if (messages.length === 0) {
    return false;
  }

  const lastMessage = messages.at(-1);
  if (!lastMessage) {
    return false;
  }

  if (lastMessage.role === 'user') {
    return true;
  }

  if (lastMessage.role === 'assistant') {
    return (
      lastMessage.status === 'streaming' && lastMessage.text.trim().length === 0
    );
  }

  return false;
}

function deriveIsResponseInProgress(messages: UIMessage[]): boolean {
  if (messages.length === 0) {
    return false;
  }

  const lastMessage = messages.at(-1);
  if (!lastMessage) {
    return false;
  }

  if (lastMessage.role === 'user') {
    return true;
  }

  return lastMessage.role === 'assistant' && lastMessage.status === 'streaming';
}

export function useAiAssistantChat() {
  const currentThreadId = useAiAssistantStore((state) => state.currentThreadId);
  const draftMessage = useAiAssistantStore((state) => state.draftMessage);
  const setCurrentThreadId = useAiAssistantStore(
    (state) => state.setCurrentThreadId
  );
  const setDraftMessage = useAiAssistantStore((state) => state.setDraftMessage);
  const [isSending, setIsSending] = useState(false);

  const {
    results: messages,
    status,
    loadMore
  } = useUIMessages(
    api.assistant.listMessages,
    currentThreadId ? { threadId: currentThreadId } : 'skip',
    { initialNumItems: INITIAL_MESSAGE_COUNT, stream: true }
  );

  const createThread = useMutation(api.assistant.createThread);
  const sendMessage = useMutation(
    api.assistant.sendMessage
  ).withOptimisticUpdate(optimisticallySendMessage(api.assistant.listMessages));

  const isResponseInProgress = useMemo(
    () => deriveIsResponseInProgress(messages),
    [messages]
  );

  const submit = useCallback(
    async (prompt: string): Promise<boolean> => {
      const trimmedPrompt = prompt.trim();
      if (!trimmedPrompt || isSending || isResponseInProgress) {
        return false;
      }

      setIsSending(true);

      try {
        let threadId = currentThreadId;
        if (!threadId) {
          const createdThread = await createThread({});
          threadId = createdThread.threadId;
          setCurrentThreadId(threadId);
        }

        await sendMessage({ threadId, prompt: trimmedPrompt });

        return true;
      } catch (error) {
        toast.error(getErrorMessage(error));

        return false;
      } finally {
        setIsSending(false);
      }
    },
    [
      createThread,
      currentThreadId,
      isResponseInProgress,
      isSending,
      sendMessage,
      setCurrentThreadId
    ]
  );

  const isAwaitingAssistant = useMemo(
    () => deriveIsAwaitingAssistant(messages),
    [messages]
  );

  const hasMessages = messages.length > 0;
  const isLoadingInitialMessages =
    currentThreadId !== null && status === 'LoadingFirstPage';
  const canStartNewChat =
    !isSending &&
    (currentThreadId !== null || hasMessages || draftMessage.trim().length > 0);

  const startNewChat = useCallback(() => {
    if (!canStartNewChat) {
      return;
    }

    setCurrentThreadId(null);
    setDraftMessage('');
  }, [canStartNewChat, setCurrentThreadId, setDraftMessage]);

  return {
    messages,
    status,
    loadMore,
    submit,
    startNewChat,
    isSending,
    isResponseInProgress,
    isAwaitingAssistant,
    hasMessages,
    isLoadingInitialMessages,
    canStartNewChat,
    currentThreadId
  };
}

export type AiAssistantChatResult = ReturnType<typeof useAiAssistantChat>;
