import { useContext } from 'react';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';

export function useDialogStack() {
  return useContext(DialogStackContext);
}
