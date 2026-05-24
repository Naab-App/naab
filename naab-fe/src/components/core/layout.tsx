import { CommandPaletteManager } from '@/components/core/command-palette/command-palette-manager';
import { SessionRecordingManager } from '@/components/core/session-recording-manager';
import { AddPatientDialogManager } from '@/components/dialogts/core/add-patient-dialog-manager';
import { CreateVisitDialogManager } from '@/components/dialogts/core/create-visit-dialog-manager';
import { DataTablePageJumpDialog } from '@/components/dialogts/core/data-table-page-jump-dialog';
import { KeyboardShortcutsDialog } from '@/components/dialogts/core/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog';
import { PaymentDialog } from '@/components/dialogts/core/payment-dialog/payment-dialog';
import { useKbdPressEffect } from '@/hooks/core/kbd-press-effect';
import { useOrganizationCacheBoundary } from '@/hooks/core/organization-cache-boundary';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';

function useLayoutShell() {
  useKbdPressEffect();
  useOrganizationCacheBoundary();

  return usePaymentDialog();
}

export function Layout() {
  const paymentDialog = useLayoutShell();

  return (
    <>
      <PaymentDialog paymentDialog={paymentDialog} />
      <CommandPaletteManager />
      <AddPatientDialogManager />
      <CreateVisitDialogManager />
      <DataTablePageJumpDialog />
      <KeyboardShortcutsDialog />
      <SessionRecordingManager />
    </>
  );
}
