import { toast } from 'sonner';

const LOADING_DURATION = 4000;
const activeLoadingToasts = new Set<string | number>();

/**
 * Shows a loading toast that can transition to success or error.
 *
 * - Loading state shows a spinner and stays visible for 4 seconds.
 * - Call `.success(id, message)` to transition to success state.
 * - Call `.error(id, message)` to transition to error state.
 * - If the loading toast has already been dismissed, a new toast is shown instead.
 *
 * @example
 * ```ts
 * const id = loadingToast.show('Exporting data...');
 * try {
 *   await exportData();
 *   loadingToast.success(id, 'Export completed!');
 * } catch {
 *   loadingToast.error(id, 'Export failed.');
 * }
 * ```
 */
export const loadingToast = {
  show(message: string): string | number {
    const id = toast.loading(message, { duration: LOADING_DURATION });
    activeLoadingToasts.add(id);
    setTimeout(() => {
      activeLoadingToasts.delete(id);
    }, LOADING_DURATION + 500);
    return id;
  },

  success(id: string | number, message: string): void {
    if (activeLoadingToasts.has(id)) {
      activeLoadingToasts.delete(id);
      toast.success(message, { id });
    } else {
      toast.success(message);
    }
  },

  error(id: string | number, message: string): void {
    if (activeLoadingToasts.has(id)) {
      activeLoadingToasts.delete(id);
      toast.error(message, { id });
    } else {
      toast.error(message);
    }
  }
};
