import { toast } from 'sonner';

const LOADING_DURATION = 4000;
const activeLoadingToasts = new Set<string | number>();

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
