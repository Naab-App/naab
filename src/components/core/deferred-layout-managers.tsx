import { CommandPalette } from '@/components/core/command-palette/command-palette';
import { CreateVisitDialogManager } from '@/components/dialogts/core/create-visit-dialog-manager';
import { KeyboardShortcutsDialog } from '@/components/dialogts/core/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog';
import { PaymentDialogManager } from '@/components/dialogts/core/payment-dialog-manager';
import { useKeyboardShortcutsManager } from '@/hooks/core/keyboard-shortcuts-manager';

export function DeferredLayoutManagers() {
  useKeyboardShortcutsManager();

  return (
    <>
      <CommandPalette />
      <CreateVisitDialogManager />
      <PaymentDialogManager />
      <KeyboardShortcutsDialog />
    </>
  );
}
