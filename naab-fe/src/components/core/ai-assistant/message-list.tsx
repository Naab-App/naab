import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ProposedActionCard } from '@/components/core/ai-assistant/proposed-action-card';
import { cn } from '@/utils/common/cn';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    argumentsJson: string;
    status: 'pending' | 'executed' | 'rejected' | 'failed' | 'cancelled';
    resultJson?: string;
    errorCode?: string;
  }>;
  toolName?: string;
  createdAt: number;
}

interface MessageListProps {
  messages: AssistantMessage[];
  conversationId?: string;
  isThinking?: boolean;
  className?: string;
}

export function MessageList({
  messages,
  conversationId,
  isThinking,
  className
}: MessageListProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages.length, isThinking]);

  return (
    <div
      ref={scrollRef}
      className={cn('flex flex-col gap-3 overflow-y-auto px-3 py-2', className)}
    >
      {messages.length === 0 && !isThinking ? <EmptyState /> : null}
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} conversationId={conversationId} />
      ))}
      {isThinking ? (
        <div className="flex items-center gap-1 text-xs text-text-tertiary px-2">
          <span className="size-1.5 rounded-full bg-text-tertiary animate-pulse" />
          <span className="size-1.5 rounded-full bg-text-tertiary animate-pulse [animation-delay:120ms]" />
          <span className="size-1.5 rounded-full bg-text-tertiary animate-pulse [animation-delay:240ms]" />
          <span className="ms-1">
            {t('ai.thinking', { defaultValue: 'Thinking…' })}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function EmptyState() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-10 text-center px-4 gap-2">
      <span className="text-base font-semibold text-text-primary">
        {t('ai.empty.title', { defaultValue: "Hi, I'm Naab AI" })}
      </span>
      <span className="text-sm text-text-tertiary max-w-xs">
        {t('ai.empty.subtitle', {
          defaultValue:
            'Ask me anything about your clinic — I can search patients, schedule visits, record payments, and more.'
        })}
      </span>
    </div>
  );
}

function MessageBubble({
  message,
  conversationId
}: {
  message: AssistantMessage;
  conversationId?: string;
}) {
  if (message.role === 'tool') {
    // Tool result messages aren't shown directly — the assistant turn
    // before/after them carries the human-readable summary.
    return null;
  }
  const isUser = message.role === 'user';
  const hasContent = message.content && message.content.trim().length > 0;
  const hasPending =
    message.toolCalls?.some((tc) => tc.status === 'pending') ?? false;

  return (
    <div className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}>
      {hasContent ? (
        <div
          className={cn(
            'max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap wrap-break-word',
            isUser
              ? 'bg-primary text-primary-foreground'
              : 'bg-background-surface text-text-primary'
          )}
        >
          {message.content}
        </div>
      ) : null}
      {message.toolCalls && message.toolCalls.length > 0 ? (
        <div className="mt-2 flex flex-col gap-2 w-full max-w-[95%]">
          {message.toolCalls.map((tc) => {
            if (tc.status === 'pending' && conversationId) {
              return (
                <ProposedActionCard
                  key={tc.id}
                  conversationId={conversationId}
                  action={{
                    id: tc.id,
                    name: tc.name,
                    arguments: tc.argumentsJson,
                    side: inferSide(tc.name)
                  }}
                />
              );
            }

            return (
              <ResolvedToolBadge
                key={tc.id}
                name={tc.name}
                status={tc.status}
              />
            );
          })}
          {!hasContent && hasPending ? null : null}
        </div>
      ) : null}
    </div>
  );
}

function inferSide(name: string): 'read' | 'write' | 'destructive' {
  if (
    name.startsWith('archive_') ||
    name.endsWith('_remove') ||
    name.endsWith('_cancel')
  )
    return 'destructive';
  if (
    name.startsWith('search_') ||
    name.startsWith('list_') ||
    name.startsWith('get_')
  )
    return 'read';

  return 'write';
}

function ResolvedToolBadge({
  name,
  status
}: {
  name: string;
  status: AssistantMessage['toolCalls'] extends Array<infer U> | undefined
    ? U extends { status: infer S }
      ? S
      : never
    : never;
}) {
  const cls =
    status === 'failed'
      ? 'bg-destructive/10 text-destructive border-destructive/30'
      : status === 'rejected' || status === 'cancelled'
        ? 'bg-background-surface text-text-tertiary border-border-default'
        : 'bg-success/10 text-success border-success/30';
  const label =
    status === 'failed'
      ? 'Failed'
      : status === 'rejected' || status === 'cancelled'
        ? 'Cancelled'
        : 'Done';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 self-start text-xs px-2 py-0.5 rounded-md border',
        cls
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="opacity-70">· {name}</span>
    </span>
  );
}
