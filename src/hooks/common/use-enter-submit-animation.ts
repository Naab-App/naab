import { useDialogSubmitStore } from '@/stores/dialog-submit';

export function useEnterSubmitAnimation() {
  const isEnterPressed = useDialogSubmitStore((state) => state.isEnterPressed);
  const hasHandlers = useDialogSubmitStore((state) => state.handlers.size > 0);

  return {
    isEnterPressed: isEnterPressed && hasHandlers,
    animationClassName: isEnterPressed && hasHandlers ? 'scale-[0.99]' : ''
  };
}
