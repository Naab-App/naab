import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/convex/api';
import type { Id } from '@convex-be/_generated/dataModel';
import {
  Archive,
  Microphone,
  PaperPlaneRight,
  Plus,
  Sparkle,
  Stop
} from '@phosphor-icons/react';
import { useAction, useMutation, useQuery } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  type AssistantMessage,
  MessageList
} from '@/components/core/ai-assistant/message-list';
import { Waveform } from '@/components/core/ai-assistant/waveform';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMicLevel, useSpeech } from '@/hooks/core/ai-assistant';
import { useAssistantStore } from '@/stores/ai-assistant/store';
import { cn } from '@/utils/common/cn';

export function AssistantPage() {
  const { t, i18n } = useTranslation();
  const conversationId = useAssistantStore((s) => s.conversationId);
  const setConversationId = useAssistantStore((s) => s.setConversationId);
  const consumePendingQuery = useAssistantStore((s) => s.consumePendingQuery);

  const [draft, setDraft] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const conversations = useQuery(api.aiAssistant.listConversations, {
    limit: 50
  });
  const conversation = useQuery(
    api.aiAssistant.getConversation,
    conversationId
      ? {
          conversationId: conversationId as unknown as Id<'aiConversations'>
        }
      : 'skip'
  );
  const send = useAction(api.aiAssistant.sendMessage);
  const archive = useMutation(api.aiAssistant.archiveConversation);

  useEffect(() => {
    const pending = consumePendingQuery();
    if (pending) setDraft(pending);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [consumePendingQuery]);

  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-US';
  const speech = useSpeech({
    locale,
    continuous: false,
    onInterim: (text) => useAssistantStore.getState().setVoiceInterim(text),
    onFinal: (text) => {
      useAssistantStore.getState().setVoiceInterim('');
      void handleSend(text);
    }
  });
  const micLevel = useMicLevel(speech.isListening);

  const messages: AssistantMessage[] = useMemo(
    () =>
      (conversation?.messages ?? []).map((m) => ({
        id: m.id as unknown as string,
        role: m.role,
        content: m.content,
        toolCalls: m.toolCalls?.map((tc) => ({
          id: tc.id,
          name: tc.name,
          argumentsJson: tc.argumentsJson,
          status: tc.status,
          resultJson: tc.resultJson,
          errorCode: tc.errorCode
        })),
        toolName: m.toolName,
        createdAt: m.createdAt
      })),
    [conversation]
  );

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? draft).trim();
    if (!text || isThinking) return;
    setDraft('');
    setIsThinking(true);
    try {
      const result = await send({
        message: text,
        conversationId: (conversationId ?? undefined) as
          | Id<'aiConversations'>
          | undefined,
        mode: 'chat',
        locale: i18n.language === 'ar' ? 'ar' : 'en'
      });
      if (
        result.conversationId &&
        result.conversationId !== (conversationId as unknown)
      ) {
        setConversationId(result.conversationId as unknown as string);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(
        t('ai.send.failed', {
          defaultValue: 'Could not send message: {{error}}',
          error: message
        })
      );
    } finally {
      setIsThinking(false);
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await archive({
        conversationId: id as unknown as Id<'aiConversations'>
      });
      if (conversationId === id) {
        setConversationId(null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(message);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[280px_minmax(0,1fr)] h-full min-h-0">
      <aside className="border-e border-border-default bg-background-subtle flex flex-col min-h-0">
        <div className="flex items-center justify-between gap-2 p-3 border-b border-border-default">
          <span className="text-sm font-semibold flex items-center gap-2">
            <Sparkle weight="fill" className="text-primary" size={16} />
            {t('ai.fullscreen.conversations', {
              defaultValue: 'Conversations'
            })}
          </span>
          <Button
            size="equal"
            variant="ghost"
            title={t('ai.fullscreen.newChat', { defaultValue: 'New chat' })}
            onClick={() => setConversationId(null)}
          >
            <Plus size={16} />
          </Button>
        </div>
        <ul className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
          {(conversations ?? []).length === 0 ? (
            <li className="text-xs text-text-tertiary p-2">
              {t('ai.fullscreen.empty', {
                defaultValue: 'No conversations yet.'
              })}
            </li>
          ) : (
            conversations?.map((c) => {
              const id = c.id as unknown as string;
              const isActive = id === conversationId;

              return (
                <li key={id} className="flex items-stretch gap-1">
                  <button
                    type="button"
                    onClick={() => setConversationId(id)}
                    className={cn(
                      'flex-1 text-start rounded-md px-2 py-2 truncate text-sm',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'hover:bg-background-base'
                    )}
                  >
                    <div className="font-medium truncate">{c.title}</div>
                    <div className="text-[10px] text-text-tertiary uppercase tracking-wide">
                      {c.mode}
                    </div>
                  </button>
                  <Button
                    size="equal"
                    variant="ghost"
                    title={t('ai.fullscreen.archive', {
                      defaultValue: 'Archive'
                    })}
                    onClick={() => handleArchive(id)}
                  >
                    <Archive size={14} />
                  </Button>
                </li>
              );
            })
          )}
        </ul>
      </aside>
      <section className="flex flex-col min-h-0">
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border-default">
          <div className="flex flex-col">
            <span className="text-base font-semibold">
              {conversation?.conversation.title ??
                t('ai.fullscreen.newChat', { defaultValue: 'New chat' })}
            </span>
            <span className="text-[10px] text-text-tertiary uppercase tracking-wide">
              {t('ai.dock.subtitle', {
                defaultValue: 'Naab AI · {{model}}',
                model: conversation?.conversation.model ?? 'qwen3:4b'
              })}
            </span>
          </div>
          {speech.isListening || speech.isSpeaking ? (
            <div className="size-12">
              <Waveform level={micLevel} active />
            </div>
          ) : null}
        </header>
        <MessageList
          messages={messages}
          conversationId={conversationId ?? undefined}
          isThinking={isThinking}
          className="flex-1"
        />
        <form
          className="flex items-center gap-2 px-4 py-3 border-t border-border-default"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
        >
          <Input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            size="md"
            placeholder={t('ai.dock.placeholder', {
              defaultValue: 'Ask Naab AI…'
            })}
            className="flex-1"
            disabled={isThinking}
          />
          {speech.isSupported ? (
            <Button
              size="equal"
              type="button"
              variant={speech.isListening ? 'destructive' : 'ghost'}
              onClick={() =>
                speech.isListening ? speech.stop() : speech.start()
              }
              title={
                speech.isListening
                  ? t('ai.dock.stopMic', { defaultValue: 'Stop' })
                  : t('ai.dock.startMic', { defaultValue: 'Speak' })
              }
            >
              {speech.isListening ? (
                <Stop size={16} />
              ) : (
                <Microphone size={16} />
              )}
            </Button>
          ) : null}
          <Button
            size="equal"
            type="submit"
            variant="primary"
            disabled={isThinking || draft.trim().length === 0}
            title={t('ai.dock.send', { defaultValue: 'Send' })}
          >
            <PaperPlaneRight size={16} weight="fill" />
          </Button>
        </form>
      </section>
    </div>
  );
}
