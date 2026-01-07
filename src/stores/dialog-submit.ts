import { create } from 'zustand';

export type DialogSubmitHandler = {
  id: string;
  priority: number;
  onSubmit: () => void;
  isDisabled?: () => boolean;
};

interface DialogSubmitState {
  handlers: Map<string, DialogSubmitHandler>;
  isEnterPressed: boolean;
  register: (handler: DialogSubmitHandler) => void;
  unregister: (id: string) => void;
  getTopHandler: () => DialogSubmitHandler | undefined;
  triggerTopSubmit: () => boolean;
  setEnterPressed: (pressed: boolean) => void;
}

export const useDialogSubmitStore = create<DialogSubmitState>()((set, get) => ({
  handlers: new Map(),
  isEnterPressed: false,

  register: (handler) =>
    set((state) => {
      const next = new Map(state.handlers);
      next.set(handler.id, handler);
      return { handlers: next };
    }),

  unregister: (id) =>
    set((state) => {
      if (!state.handlers.has(id)) {
        return state;
      }
      const next = new Map(state.handlers);
      next.delete(id);
      return { handlers: next };
    }),

  getTopHandler: () => {
    const { handlers } = get();
    if (handlers.size === 0) return undefined;

    let topHandler: DialogSubmitHandler | undefined;
    let maxPriority = -Infinity;

    for (const handler of handlers.values()) {
      if (handler.priority > maxPriority) {
        maxPriority = handler.priority;
        topHandler = handler;
      }
    }

    return topHandler;
  },

  triggerTopSubmit: () => {
    const topHandler = get().getTopHandler();
    if (!topHandler) return false;
    if (topHandler.isDisabled?.()) return false;

    topHandler.onSubmit();
    return true;
  },

  setEnterPressed: (pressed) => set({ isEnterPressed: pressed })
}));
