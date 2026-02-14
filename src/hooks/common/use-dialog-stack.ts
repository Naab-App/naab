import { useContext } from 'react';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';

export function useDialogStack() {
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('useDialogStack must be used within a DialogStack');
  }

  return {
    activeIndex: context.activeIndex,
    setActiveIndex: context.setActiveIndex,
    isOpen: context.isOpen
  };
}
