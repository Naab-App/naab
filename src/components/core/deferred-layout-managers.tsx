import { CommandPalette } from '@/components/core/command-palette/command-palette';
import { PostStartupEffects } from '@/components/core/post-startup-effects';
import { SessionRecordingManager } from '@/components/core/session-recording-manager';
import { AddPatientDialogManager } from '@/components/dialogts/core/add-patient-dialog-manager';
import { CreateVisitDialogManager } from '@/components/dialogts/core/create-visit-dialog-manager';
import { KeyboardShortcutsDialog } from '@/components/dialogts/core/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog';
import { PaymentDialogManager } from '@/components/dialogts/core/payment-dialog-manager';
import { useDialogSubmitHotkey } from '@/hooks/core/dialog-submit-hotkey';
import { useKbdPressEffect } from '@/hooks/core/kbd-press-effect';

export function DeferredLayoutManagers() {
  useDialogSubmitHotkey();
  useKbdPressEffect();

  return (
    <>
      <PostStartupEffects />
      <CommandPalette />
      <AddPatientDialogManager />
      <CreateVisitDialogManager />
      <PaymentDialogManager />
      <KeyboardShortcutsDialog />
      {!import.meta.env.PROD && <SessionRecordingManager />}
    </>
  );
}
