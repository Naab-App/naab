import { AppointmentDetailsDialog } from '@/components/common/appointment-details-dialog';
import { AddTreatmentPlanDialogManager } from './add-treatment-plan-dialog-manager';
import { AuthGuard } from './auth-guard';
import { CommandPalette } from './command-palette/command-palette';
import { CreateAppointmentDialogManager } from './create-appointment-dialog-manager';
import { HealthCheckModal } from './health-check-modal';
import { KeyboardShortcutsButton } from './keyboard-shortcuts-button';
import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog';
import { KeyboardShortcutsManager } from './keyboard-shortcuts-manager';
import { PaymentDialogManager } from './payment-dialog-manager';
import { Toaster } from '@/components/ui/sonner';

export function Layout() {
  return (
    <>
      {/* <ReactQueryDevtools buttonPosition="bottom-left" /> */}
      <Toaster />
      <AuthGuard />
      <HealthCheckModal />
      <CommandPalette />
      <CreateAppointmentDialogManager />
      <AddTreatmentPlanDialogManager />
      <PaymentDialogManager />
      <KeyboardShortcutsManager />
      <KeyboardShortcutsDialog />
      <KeyboardShortcutsButton />
      <AppointmentDetailsDialog />
    </>
  );
}
