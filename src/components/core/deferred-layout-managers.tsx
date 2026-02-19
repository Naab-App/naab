import { CommandPalette } from '@/components/core/command-palette/command-palette';
import { AddPatientDialogManager } from '@/components/dialogts/core/add-patient-dialog-manager';
import { CreateVisitDialogManager } from '@/components/dialogts/core/create-visit-dialog-manager';
import { KeyboardShortcutsDialog } from '@/components/dialogts/core/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog';
import { PaymentDialogManager } from '@/components/dialogts/core/payment-dialog-manager';
import { useKbdPressEffect } from '@/hooks/core/kbd-press-effect';
import { useKeyboardShortcutsManager } from '@/hooks/core/keyboard-shortcuts-manager';

export function DeferredLayoutManagers() {
  useKeyboardShortcutsManager();
  useKbdPressEffect();

  return (
    <>
      <CommandPalette />
      <AddPatientDialogManager />
      <CreateVisitDialogManager />
      <PaymentDialogManager />
      <KeyboardShortcutsDialog />
    </>
  );
}
