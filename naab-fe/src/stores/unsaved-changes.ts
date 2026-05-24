import { create } from 'zustand';
import { useUserPreferencesStore } from '@/stores/user-preferences';

type RegisteredForm = { onDiscard?: () => void };

interface UnsavedChangesState {
  forms: Map<string, RegisteredForm>;
  pendingAction: (() => void) | null;
  isConfirmDialogOpen: boolean;

  registerForm: (id: string, name?: string, onDiscard?: () => void) => void;
  unregisterForm: (id: string) => void;

  requestAction: (action: () => void) => boolean;
  confirmDiscard: () => void;
  cancelDiscard: () => void;
}

export const useUnsavedChangesStore = create<UnsavedChangesState>()(
  (set, get) => ({
    forms: new Map(),
    pendingAction: null,
    isConfirmDialogOpen: false,

    registerForm: (id, _name, onDiscard) => {
      set((state) => {
        if (state.forms.get(id)?.onDiscard === onDiscard) return state;
        const forms = new Map(state.forms);
        forms.set(id, { onDiscard });
        return { forms };
      });
    },

    unregisterForm: (id) => {
      set((state) => {
        if (!state.forms.has(id)) return state;
        const forms = new Map(state.forms);
        forms.delete(id);
        return { forms };
      });
    },

    requestAction: (action) => {
      const { forms } = get();
      if (forms.size === 0) {
        action();
        return true;
      }
      if (
        useUserPreferencesStore.getState().appearance.unsavedChangesBehaviour ===
        'discard'
      ) {
        forms.forEach((form) => form.onDiscard?.());
        set({ forms: new Map(), pendingAction: null });
        action();
        return true;
      }
      set({ pendingAction: action, isConfirmDialogOpen: true });
      return false;
    },

    confirmDiscard: () => {
      const { pendingAction, forms } = get();
      forms.forEach((form) => form.onDiscard?.());
      pendingAction?.();
      set({
        forms: new Map(),
        isConfirmDialogOpen: false,
        pendingAction: null
      });
    },

    cancelDiscard: () => {
      set({ pendingAction: null, isConfirmDialogOpen: false });
    }
  })
);
