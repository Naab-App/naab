import { Suspense } from 'react';
import { lazyNamed } from '@/lib/lazy-named';
import { useKeyboardShortcutsManager } from '@/hooks/core/keyboard-shortcuts-manager';

const CommandPalette = lazyNamed(
  () => import('@/components/core/command-palette/command-palette'),
  'CommandPalette'
);

const CreateVisitDialogManager = lazyNamed(
  () => import('@/components/dialogts/core/create-visit-dialog-manager'),
  'CreateVisitDialogManager'
);

const PaymentDialogManager = lazyNamed(
  () => import('@/components/dialogts/core/payment-dialog-manager'),
  'PaymentDialogManager'
);

const KeyboardShortcutsDialog = lazyNamed(
  () =>
    import('@/components/dialogts/core/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog'),
  'KeyboardShortcutsDialog'
);

export function DeferredLayoutManagers() {
  useKeyboardShortcutsManager();

  return (
    <Suspense fallback={null}>
      <CommandPalette />
      <CreateVisitDialogManager />
      <PaymentDialogManager />
      <KeyboardShortcutsDialog />
    </Suspense>
  );
}
