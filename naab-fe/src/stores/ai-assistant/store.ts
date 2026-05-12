import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AssistantMode = 'mini' | 'voice' | 'fullscreen';

export type VoiceState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'unsupported'
  | 'denied'
  | 'error';

interface AssistantStore {
  /** Whether the assistant overlay is visible at all (any mode). */
  isOpen: boolean;
  /** Visual mode of the assistant when open. */
  mode: AssistantMode;
  /** Currently focused conversation, or `null` for "new chat". */
  conversationId: string | null;
  /** Initial query injected from triggers like the command palette. */
  pendingQuery: string | null;
  /** Voice subsystem state, drives the waveform UI. */
  voiceState: VoiceState;
  /** Last partial transcript shown to the user during STT. */
  voiceInterim: string;

  open: (options?: {
    mode?: AssistantMode;
    query?: string;
    conversationId?: string;
  }) => void;
  close: () => void;
  toggle: () => void;
  setMode: (mode: AssistantMode) => void;
  setConversationId: (id: string | null) => void;
  consumePendingQuery: () => string | null;
  setVoiceState: (state: VoiceState) => void;
  setVoiceInterim: (text: string) => void;
}

export const useAssistantStore = create<AssistantStore>()(
  persist(
    (set, get) => ({
      isOpen: false,
      mode: 'mini',
      conversationId: null,
      pendingQuery: null,
      voiceState: 'idle',
      voiceInterim: '',

      open: (options) =>
        set((state) => ({
          isOpen: true,
          mode: options?.mode ?? state.mode,
          conversationId:
            options?.conversationId !== undefined
              ? options.conversationId
              : state.conversationId,
          pendingQuery: options?.query ?? state.pendingQuery
        })),
      close: () => set({ isOpen: false, voiceState: 'idle' }),
      toggle: () => set({ isOpen: !get().isOpen }),
      setMode: (mode) => set({ mode }),
      setConversationId: (conversationId) => set({ conversationId }),
      consumePendingQuery: () => {
        const q = get().pendingQuery;
        if (q !== null) set({ pendingQuery: null });

        return q;
      },
      setVoiceState: (voiceState) => set({ voiceState }),
      setVoiceInterim: (voiceInterim) => set({ voiceInterim })
    }),
    {
      name: 'naab-ai-assistant',
      partialize: (state) => ({ mode: state.mode })
    }
  )
);
