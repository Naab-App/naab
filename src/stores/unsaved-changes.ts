import { create } from 'zustand';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface FormEntry {
  id: string;
  name?: string;
  onDiscard?: () => void;
}

interface UnsavedChangesState {
  forms: Map<string, FormEntry>;
  pendingAction: (() => void) | null;
  isConfirmDialogOpen: boolean;

  registerForm: (id: string, name?: string, onDiscard?: () => void) => void;
  unregisterForm: (id: string) => void;
  updateFormDiscard: (id: string, onDiscard: () => void) => void;

  requestAction: (action: () => void) => boolean;
  confirmDiscard: () => void;
  cancelDiscard: () => void;
}

export const useUnsavedChangesStore = create<UnsavedChangesState>()(
  (set, get) => ({
    forms: new Map(),
    pendingAction: null,
    isConfirmDialogOpen: false,

    registerForm: (id: string, name?: string, onDiscard?: () => void) => {
      set((state) => {
        const existing = state.forms.get(id);
        if (
          existing &&
          existing.name === name &&
          existing.onDiscard === onDiscard
        ) {
          return state;
        }

        const forms = new Map(state.forms);
        forms.set(id, { id, name, onDiscard });

        return { forms };
      });
    },

    unregisterForm: (id: string) => {
      set((state) => {
        if (!state.forms.has(id)) return state;
        const forms = new Map(state.forms);
        forms.delete(id);

        return { forms };
      });
    },

    updateFormDiscard: (id: string, onDiscard: () => void) => {
      set((state) => {
        const existing = state.forms.get(id);
        if (!existing) return state;
        if (existing.onDiscard === onDiscard) return state;
        const forms = new Map(state.forms);
        forms.set(id, { ...existing, onDiscard });

        return { forms };
      });
    },

    requestAction: (action: () => void) => {
      const { forms } = get();
      if (forms.size === 0) {
        action();

        return true;
      }

      const { unsavedChangesBehaviour } =
        useUserPreferencesStore.getState().appearance;
      if (unsavedChangesBehaviour === 'discard') {
        for (const form of forms.values()) {
          form.onDiscard?.();
        }
        set({ forms: new Map(), pendingAction: null });
        action();

        return true;
      }

      set({ pendingAction: action, isConfirmDialogOpen: true });

      return false;
    },

    confirmDiscard: () => {
      const { pendingAction, forms } = get();
      for (const form of forms.values()) {
        form.onDiscard?.();
      }
      set({ forms: new Map(), isConfirmDialogOpen: false });
      pendingAction?.();
      set({ pendingAction: null });
    },

    cancelDiscard: () => {
      set({ pendingAction: null, isConfirmDialogOpen: false });
    }
  })
);
