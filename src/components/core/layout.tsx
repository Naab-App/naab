import { useRouterState } from '@tanstack/react-router';

import { Toaster } from '@/components/ui/sonner';
import { getRouteType } from '@/constants/core/route-config';
import { useKeyboardShortcutsManager } from '@/hooks/core/keyboard-shortcuts-manager';

import { CommandPalette } from './command-palette/command-palette';
import { ConnectionCheckOverlay } from './connection-check-overlay';
import { CreateVisitDialogManager } from './create-visit-dialog-manager';
import { KeyboardShortcutsDialog } from './keyboard-shortcuts-dialog';
import { PaymentDialogManager } from './payment-dialog-manager';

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
      {!isAuthRoute && (
        <>
          <Toaster />
          <CommandPalette />
          <CreateVisitDialogManager />
          <PaymentDialogManager />
          <KeyboardShortcutsDialog />
        </>
      )}
    </>
  );
}
