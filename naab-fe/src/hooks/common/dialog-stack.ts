import { useContext } from 'react';
import { DialogStackContext } from '@/components/dialogts/dialog-stack-context';

export function useDialogStack() {
  return useContext(DialogStackContext);
}
