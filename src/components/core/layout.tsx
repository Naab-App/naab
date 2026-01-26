import { useRouterState } from '@tanstack/react-router';

import { AddTreatmentPlanDialogManager } from './add-treatment-plan-dialog-manager';
import { AuthGuard } from './auth-guard';
import { CommandPalette } from './command-palette/command-palette';
import { CreateAppointmentDialogManager } from './create-appointment-dialog-manager';
import { HealthCheckModal } from './health-check-modal';
import { KeyboardShortcutsButton } from './keyboard-shortcuts-button';
import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog';
import { KeyboardShortcutsManager } from './keyboard-shortcuts-manager';
import { PaymentDialogManager } from './payment-dialog-manager';
import { AppointmentDetailsDialog } from '@/components/common/appointment-details-dialog';
import { Toaster } from '@/components/ui/sonner';

const AUTH_ROUTES = [
  '/sign-in',
  '/sign-up',
  '/verify-email',
  '/verify-otp',
  '/forgot-password',
  '/set-new-password',
  '/accept-invitation',
  '/create-clinic',
  '/select-clinic'
];

export function Layout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  return (
    <>
      <Toaster />
      <AuthGuard />
      {!isAuthRoute && (
        <>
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
      )}
    </>
  );
}
