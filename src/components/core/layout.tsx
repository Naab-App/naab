import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { CommandPalette } from './command-palette/command-palette';
import { CreateAppointmentDialogManager } from './create-appointment-dialog-manager';
import { KeyboardShortcutsManager } from './keyboard-shortcuts-manager';
import { Toaster } from '@/components/ui/sonner';

export default function Layout() {
  return (
    <>
      <ReactQueryDevtools buttonPosition="bottom-left" />
      <Toaster />
      <CommandPalette />
      <CreateAppointmentDialogManager />
      <KeyboardShortcutsManager />
    </>
  );
}
