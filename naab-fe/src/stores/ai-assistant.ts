import { create } from 'zustand';
import { useUserPreferencesStore } from '@/stores/user-preferences';

function getPreferredPanelExpanded(): boolean {
  return useUserPreferencesStore.getState().appearance.aiAssistantPanelExpanded;
}

interface AiAssistantState {
  isOpen: boolean;
  isExpanded: boolean;
  draftMessage: string;
  currentThreadId: string | null;
  open: () => void;
  close: () => void;
  toggle: () => void;
  toggleExpanded: () => void;
  setExpanded: (isExpanded: boolean) => void;
  setDraftMessage: (message: string) => void;
  setCurrentThreadId: (threadId: string | null) => void;
}

export const useAiAssistantStore = create<AiAssistantState>()((set) => ({
  isOpen: false,
  isExpanded: false,
  draftMessage: '',
  currentThreadId: null,
  open: () => set({ isOpen: true, isExpanded: getPreferredPanelExpanded() }),
  close: () => set({ isOpen: false, isExpanded: false }),
  toggle: () =>
    set((state) =>
      state.isOpen
        ? { isOpen: false, isExpanded: false }
        : { isOpen: true, isExpanded: getPreferredPanelExpanded() }
    ),
  toggleExpanded: () => set((state) => ({ isExpanded: !state.isExpanded })),
  setExpanded: (isExpanded) => set({ isExpanded }),
  setDraftMessage: (message) => set({ draftMessage: message }),
  setCurrentThreadId: (threadId) => set({ currentThreadId: threadId })
}));
