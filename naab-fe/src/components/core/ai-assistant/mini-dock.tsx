import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/convex/api';
import type { Id } from '@convex-be/_generated/dataModel';
import {
  ArrowsOutSimple,
  Microphone,
  PaperPlaneRight,
  Sparkle,
  Stop,
  X
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useAction, useQuery } from 'convex/react';
import { AnimatePresence, motion } from 'motion/react';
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

export function AssistantMiniDock() {
  const { t, i18n } = useTranslation();
  const isOpen = useAssistantStore((s) => s.isOpen);
  const mode = useAssistantStore((s) => s.mode);
  const close = useAssistantStore((s) => s.close);
  const setMode = useAssistantStore((s) => s.setMode);
  const conversationId = useAssistantStore((s) => s.conversationId);
  const setConversationId = useAssistantStore((s) => s.setConversationId);
  const consumePendingQuery = useAssistantStore((s) => s.consumePendingQuery);

  const [draft, setDraft] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const conversation = useQuery(
    api.aiAssistant.getConversation,
    conversationId
      ? { conversationId: conversationId as unknown as Id<'aiConversations'> }
      : 'skip'
  );

  const send = useAction(api.aiAssistant.sendMessage);
  const navigate = useNavigate();

  // Pop the pending query (e.g. from command palette) into the input.
  useEffect(() => {
    if (!isOpen) return;
    const pending = consumePendingQuery();
    if (pending) setDraft(pending);
  }, [isOpen, consumePendingQuery]);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-US';
  const speech = useSpeech({
    locale,
    continuous: false,
    onInterim: (text) => useAssistantStore.getState().setVoiceInterim(text),
    onFinal: (text) => {
      useAssistantStore.getState().setVoiceInterim('');
      setDraft((d) => (d ? `${d} ${text}` : text));
      void handleSend(text);
    }
  });
  const micLevel = useMicLevel(speech.isListening);

  const messages: AssistantMessage[] = (conversation?.messages ?? []).map(
    (m) => ({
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
    })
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
        mode: mode === 'voice' ? 'voice' : 'chat',
        locale: i18n.language === 'ar' ? 'ar' : 'en'
      });
      if (
        result.conversationId &&
        result.conversationId !== (conversationId as unknown)
      ) {
        setConversationId(result.conversationId as unknown as string);
      }
      // Speak the assistant's reply if voice mode is active.
      if (
        mode === 'voice' &&
        result.assistantText &&
        speech.isSupported &&
        !speech.isSpeaking
      ) {
        speech.speak(result.assistantText);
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

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {mode === 'voice' ? (
        <VoiceBubble
          key="bubble"
          micLevel={micLevel}
          isListening={speech.isListening}
          isSpeaking={speech.isSpeaking}
          onClick={() => setMode('mini')}
          onStartListening={() => speech.start()}
          onStopListening={() => speech.stop()}
          onClose={close}
        />
      ) : (
        <motion.div
          key="dock"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          className={cn(
            'fixed z-50 bottom-4 inset-e-4 w-[min(calc(100vw-2rem),22rem)] h-128 max-h-[80vh]',
            'bg-background-base border border-border-default rounded-2xl shadow-2xl',
            'flex flex-col overflow-hidden'
          )}
          data-dms-dialog-open="true"
          role="dialog"
          aria-label={t('ai.dock.title', { defaultValue: 'Naab AI' })}
        >
          <header className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border-default">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-primary">
                <Sparkle weight="fill" size={18} />
              </span>
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-sm font-semibold truncate">
                  {conversation?.conversation.title ??
                    t('ai.dock.newChat', { defaultValue: 'New chat' })}
                </span>
                <span className="text-[10px] text-text-tertiary uppercase tracking-wide">
                  {t('ai.dock.subtitle', {
                    defaultValue: 'Naab AI · {{model}}',
                    model: conversation?.conversation.model ?? 'qwen3:4b'
                  })}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="equal"
                variant="ghost"
                title={t('ai.dock.voiceMode', { defaultValue: 'Voice mode' })}
                onClick={() => setMode('voice')}
              >
                <Microphone size={16} />
              </Button>
              <Button
                size="equal"
                variant="ghost"
                title={t('ai.dock.fullscreen', {
                  defaultValue: 'Open fullscreen'
                })}
                onClick={() => {
                  close();
                  void navigate({ to: '/assistant' });
                }}
              >
                <ArrowsOutSimple size={16} />
              </Button>
              <Button
                size="equal"
                variant="ghost"
                title={t('common.close', { defaultValue: 'Close' })}
                onClick={close}
              >
                <X size={16} />
              </Button>
            </div>
          </header>
          <MessageList
            messages={messages}
            conversationId={conversationId ?? undefined}
            isThinking={isThinking}
            className="flex-1"
          />
          <form
            className="flex items-center gap-2 px-3 py-2 border-t border-border-default"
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function VoiceBubble({
  micLevel,
  isListening,
  isSpeaking,
  onClick,
  onStartListening,
  onStopListening,
  onClose
}: {
  micLevel: number;
  isListening: boolean;
  isSpeaking: boolean;
  onClick: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className={cn(
        'fixed z-50 bottom-6 inset-e-6 w-24 h-24 rounded-full',
        'bg-background-base border border-border-default shadow-2xl',
        'flex items-center justify-center cursor-pointer',
        isListening && 'ring-4 ring-primary/30',
        isSpeaking && 'ring-4 ring-success/30'
      )}
      onClick={(e) => {
        // Click expands chat unless the click was on the inner mic button.
        if ((e.target as HTMLElement).closest('[data-voice-action]')) return;
        onClick();
      }}
      role="button"
      aria-label={t('ai.voice.bubble', { defaultValue: 'Naab AI voice' })}
    >
      <div className="absolute inset-3">
        <Waveform level={micLevel} active={isListening || isSpeaking} />
      </div>
      <div className="relative flex flex-col items-center gap-1">
        <button
          type="button"
          data-voice-action
          className={cn(
            'rounded-full p-2 transition-colors',
            isListening
              ? 'bg-destructive text-white'
              : 'bg-primary text-primary-foreground'
          )}
          onClick={() => (isListening ? onStopListening() : onStartListening())}
        >
          {isListening ? <Stop size={16} /> : <Microphone size={16} />}
        </button>
      </div>
      <button
        data-voice-action
        type="button"
        className="absolute -top-1 -inset-e-1 rounded-full bg-background-base border border-border-default p-0.5 text-text-tertiary hover:text-text-primary"
        onClick={onClose}
      >
        <X size={12} />
      </button>
    </motion.div>
  );
}
