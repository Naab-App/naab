import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState
} from 'react';
import { api } from '@/lib/convex/api';
import { getErrorMessage } from '@/lib/errors';
import {
  type UIMessage,
  optimisticallySendMessage,
  useUIMessages
} from '@convex-dev/agent/react';
import { useMutation } from 'convex/react';
import { toast } from 'sonner';
import { getMessageReasoningPartsSignature } from '@/hooks/core/ai-assistant-message';
import { useAiAssistantStore } from '@/stores/ai-assistant';

const INITIAL_MESSAGE_COUNT = 30;
const OPTIMISTIC_MESSAGE_ID_PREFIX = 'optimistic-assistant-message:';
const NEW_CHAT_VIEW_KEY = 'new-chat';

type AiAssistantChatStatus =
  | 'LoadingFirstPage'
  | 'CanLoadMore'
  | 'LoadingMore'
  | 'Exhausted';

interface PendingFirstMessage {
  requestId: string;
  threadId: string | null;
  prompt: string;
  message: UIMessage;
}

interface AiAssistantChatView {
  key: string;
  threadId: string | null;
  messages: UIMessage[];
  status: AiAssistantChatStatus;
  hasMessages: boolean;
  isAwaitingAssistant: boolean;
  isResponseInProgress: boolean;
}

function createOptimisticMessageId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${OPTIMISTIC_MESSAGE_ID_PREFIX}${crypto.randomUUID()}`;
  }

  return `${OPTIMISTIC_MESSAGE_ID_PREFIX}${Date.now()}:${Math.random()
    .toString(36)
    .slice(2)}`;
}

function createPendingFirstMessage(prompt: string): PendingFirstMessage {
  const id = createOptimisticMessageId();
  const timestamp = Date.now();

  return {
    requestId: id,
    threadId: null,
    prompt,
    message: {
      id,
      key: id,
      _creationTime: timestamp,
      order: 0,
      stepOrder: 0,
      status: 'pending',
      role: 'user',
      text: prompt,
      parts: [{ type: 'text', text: prompt }]
    }
  };
}

function isMatchingUserMessage(message: UIMessage, prompt: string): boolean {
  return message.role === 'user' && message.text === prompt;
}

function shouldShowPendingFirstMessage(
  pendingFirstMessage: PendingFirstMessage | null,
  currentThreadId: string | null,
  messages: UIMessage[]
): pendingFirstMessage is PendingFirstMessage {
  if (!pendingFirstMessage) {
    return false;
  }

  if (
    pendingFirstMessage.threadId &&
    currentThreadId &&
    pendingFirstMessage.threadId !== currentThreadId
  ) {
    return false;
  }

  return !messages.some((message) =>
    isMatchingUserMessage(message, pendingFirstMessage.prompt)
  );
}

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

  return (
    lastMessage.role === 'assistant' &&
    (lastMessage.status === 'pending' || lastMessage.status === 'streaming')
  );
}

function buildChatView(
  threadId: string | null,
  messages: UIMessage[],
  status: AiAssistantChatStatus
): AiAssistantChatView {
  return {
    key: threadId ?? NEW_CHAT_VIEW_KEY,
    threadId,
    messages,
    status,
    hasMessages: messages.length > 0,
    isAwaitingAssistant: deriveIsAwaitingAssistant(messages),
    isResponseInProgress: deriveIsResponseInProgress(messages)
  };
}

function areChatViewsEqual(
  current: AiAssistantChatView,
  next: AiAssistantChatView
): boolean {
  if (
    current.key !== next.key ||
    current.status !== next.status ||
    current.hasMessages !== next.hasMessages ||
    current.isAwaitingAssistant !== next.isAwaitingAssistant ||
    current.isResponseInProgress !== next.isResponseInProgress
  ) {
    return false;
  }

  if (current.messages.length !== next.messages.length) {
    return false;
  }

  for (let index = 0; index < current.messages.length; index += 1) {
    const currentMessage = current.messages[index];
    const nextMessage = next.messages[index];
    if (
      currentMessage.key !== nextMessage.key ||
      currentMessage.status !== nextMessage.status ||
      currentMessage.text !== nextMessage.text ||
      getMessageReasoningPartsSignature(currentMessage) !==
        getMessageReasoningPartsSignature(nextMessage)
    ) {
      return false;
    }
  }

  return true;
}

export function useAiAssistantChat() {
  const currentThreadId = useAiAssistantStore((state) => state.currentThreadId);
  const setCurrentThreadId = useAiAssistantStore(
    (state) => state.setCurrentThreadId
  );
  const setDraftMessage = useAiAssistantStore((state) => state.setDraftMessage);
  const [isSending, setIsSending] = useState(false);
  const [pendingFirstMessage, setPendingFirstMessage] =
    useState<PendingFirstMessage | null>(null);
  const [lastCreatedThreadId, setLastCreatedThreadId] = useState<string | null>(
    null
  );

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

  useEffect(() => {
    if (!pendingFirstMessage || !currentThreadId) {
      return;
    }

    if (
      messages.some((message) =>
        isMatchingUserMessage(message, pendingFirstMessage.prompt)
      )
    ) {
      setPendingFirstMessage(null);
    }
  }, [currentThreadId, messages, pendingFirstMessage]);

  const visibleMessages = useMemo(() => {
    if (
      !shouldShowPendingFirstMessage(
        pendingFirstMessage,
        currentThreadId,
        messages
      )
    ) {
      return messages;
    }

    return [...messages, pendingFirstMessage.message];
  }, [currentThreadId, messages, pendingFirstMessage]);

  const liveChatView = useMemo(
    () => buildChatView(currentThreadId, visibleMessages, status),
    [currentThreadId, status, visibleMessages]
  );
  const [displayedChatView, setDisplayedChatView] =
    useState<AiAssistantChatView>(() => liveChatView);
  const isLoadingInitialMessages =
    currentThreadId !== null && status === 'LoadingFirstPage';
  const isLoadingOptimisticNewChat =
    isLoadingInitialMessages &&
    currentThreadId !== null &&
    visibleMessages.length > 0 &&
    (pendingFirstMessage?.threadId === currentThreadId ||
      lastCreatedThreadId === currentThreadId);

  useLayoutEffect(() => {
    setDisplayedChatView((current) => {
      const shouldRetainCurrentView =
        isLoadingInitialMessages &&
        !isLoadingOptimisticNewChat &&
        current.key !== liveChatView.key;

      if (shouldRetainCurrentView) {
        return current;
      }

      if (areChatViewsEqual(current, liveChatView)) {
        return current;
      }

      return liveChatView;
    });
  }, [isLoadingInitialMessages, isLoadingOptimisticNewChat, liveChatView]);

  const isDisplayingPreviousChat =
    isLoadingInitialMessages &&
    !isLoadingOptimisticNewChat &&
    displayedChatView.key !== liveChatView.key;
  const isResponseInProgress =
    (isLoadingInitialMessages && !isLoadingOptimisticNewChat) ||
    liveChatView.isResponseInProgress;
  const chatViewKey =
    displayedChatView.threadId !== null &&
    displayedChatView.threadId === lastCreatedThreadId
      ? NEW_CHAT_VIEW_KEY
      : displayedChatView.key;
  const showChatLoadingOverlay =
    isLoadingInitialMessages && !isLoadingOptimisticNewChat;

  const submit = useCallback(
    async (prompt: string): Promise<boolean> => {
      const trimmedPrompt = prompt.trim();
      if (!trimmedPrompt || isSending || isResponseInProgress) {
        return false;
      }

      setIsSending(true);

      const optimisticFirstMessage = currentThreadId
        ? null
        : createPendingFirstMessage(trimmedPrompt);
      if (optimisticFirstMessage) {
        setPendingFirstMessage(optimisticFirstMessage);
      }

      try {
        let threadId = currentThreadId;
        if (!threadId) {
          const createdThread = await createThread({});
          threadId = createdThread.threadId;
          setPendingFirstMessage((current) => {
            if (
              !current ||
              current.requestId !== optimisticFirstMessage?.requestId
            ) {
              return current;
            }

            return { ...current, threadId };
          });
          setCurrentThreadId(threadId);
          setLastCreatedThreadId(threadId);
        }

        await sendMessage({ threadId, prompt: trimmedPrompt });

        return true;
      } catch (error) {
        if (optimisticFirstMessage) {
          setPendingFirstMessage((current) =>
            current?.requestId === optimisticFirstMessage.requestId
              ? null
              : current
          );
          setCurrentThreadId(null);
        }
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

  const hasMessages = displayedChatView.hasMessages;
  const canStartNewChat = !isSending && !isResponseInProgress;

  const startNewChat = useCallback(() => {
    if (!canStartNewChat) {
      return;
    }

    setPendingFirstMessage(null);
    setCurrentThreadId(null);
    setLastCreatedThreadId(null);
    setDraftMessage('');
  }, [canStartNewChat, setCurrentThreadId, setDraftMessage]);

  const selectThread = useCallback(
    (threadId: string) => {
      setPendingFirstMessage(null);
      setCurrentThreadId(threadId);
      setLastCreatedThreadId(null);
      setDraftMessage('');
    },
    [setCurrentThreadId, setDraftMessage]
  );

  return {
    messages: displayedChatView.messages,
    status: displayedChatView.status,
    loadMore,
    submit,
    startNewChat,
    selectThread,
    isSending,
    isResponseInProgress,
    isAwaitingAssistant: displayedChatView.isAwaitingAssistant,
    hasMessages,
    isLoadingInitialMessages,
    isDisplayingPreviousChat,
    chatViewKey,
    showChatLoadingOverlay,
    canStartNewChat,
    currentThreadId,
    lastCreatedThreadId
  };
}

export type AiAssistantChatResult = ReturnType<typeof useAiAssistantChat>;
