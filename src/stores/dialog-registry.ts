/**
 * Dialog Store Pattern Documentation
 *
 * The DMS frontend uses Zustand stores for dialog state management.
 * Each dialog type has its own store based on its complexity:
 *
 * ## Simple Open/Close Dialogs
 * For dialogs that only need open/close state:
 *
 * ```ts
 * import { create } from 'zustand';
 *
 * interface MyDialogState {
 *   isOpen: boolean;
 *   open: () => void;
 *   close: () => void;
 *   toggle: () => void;
 * }
 *
 * export const useMyDialogStore = create<MyDialogState>()((set) => ({
 *   isOpen: false,
 *   open: () => set({ isOpen: true }),
 *   close: () => set({ isOpen: false }),
 *   toggle: () => set((state) => ({ isOpen: !state.isOpen }))
 * }));
 * ```
 *
 * ## Dialogs with Data
 * For dialogs that need to pass data when opening:
 *
 * ```ts
 * interface MyDataDialogState {
 *   isOpen: boolean;
 *   data: MyData | null;
 *   open: (data: MyData) => void;
 *   close: () => void;
 * }
 *
 * export const useMyDataDialogStore = create<MyDataDialogState>()((set) => ({
 *   isOpen: false,
 *   data: null,
 *   open: (data) => set({ isOpen: true, data }),
 *   close: () => set({ isOpen: false, data: null })
 * }));
 * ```
 *
 * ## Usage in Components
 * - Use selectors for optimal re-renders: `const isOpen = useMyDialogStore(s => s.isOpen)`
 * - For event handlers, use getState: `useMyDialogStore.getState().toggle()`
 *
 * ## Existing Dialog Stores
 * - keyboard-shortcuts-dialog.ts - Simple toggle
 * - switch-clinic-modal.ts - Simple toggle
 * - command-palette.ts - Simple toggle
 * - appointment-details-dialog.ts - With appointment data
 * - create-appointment-dialog.ts - With options data
 * - add-treatment-plan-dialog.ts - With options data
 * - payment-dialog.ts - With invoice and state data
 * - transfer-appointment-dialog.ts - With transfer data
 *
 * Note: The open-dialogs.ts store is a separate registry for tracking all
 * open dialogs and their close callbacks, used for features like "close all".
 */
export {};
