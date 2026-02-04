import { useRouterState } from '@tanstack/react-router';

import { getRouteType } from '@/constants/core/route-config';
import { AddTreatmentPlanDialogManager } from './add-treatment-plan-dialog-manager';
import { CommandPalette } from './command-palette/command-palette';
import { CreateAppointmentDialogManager } from './create-appointment-dialog-manager';
import { ConnectionCheckOverlay } from './connection-check-overlay';
import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog';
import { PaymentDialogManager } from './payment-dialog-manager';
import { AppointmentDetailsDialog } from '@/components/common/appointment-details-dialog';
import { Toaster } from '@/components/ui/sonner';
import { useKeyboardShortcutsManager } from '@/hooks/core/keyboard-shortcuts-manager';

export function Layout() {
  useKeyboardShortcutsManager();
  const isAuthRoute = useRouterState({
    select: (state) => {
      const routeType = getRouteType(state.location.pathname);
      return routeType === 'guest' || routeType === 'setup';
    }
  });

  return (
    <>
      <ConnectionCheckOverlay />
      {!isAuthRoute && <>
        <Toaster />
        <CommandPalette />
        <CreateAppointmentDialogManager />
        <AddTreatmentPlanDialogManager />
        <PaymentDialogManager />
        <KeyboardShortcutsDialog />
        <AppointmentDetailsDialog />
      </>}
    </>
  );
}
