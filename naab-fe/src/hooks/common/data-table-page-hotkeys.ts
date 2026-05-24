import { useHotkey } from '@tanstack/react-hotkeys';
import { useHasConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

function runTableShortcut(callback: () => void) {
  const dialogsStore = useDialogsStore.getState();
  if (dialogsStore.hasOpenDialogs()) {
    dialogsStore.closeAll();
  }
  callback();
}

const tableHotkeyOptions = (enabled: boolean, ignoreInputs: boolean) =>
  ({
    enabled,
    preventDefault: true,
    ignoreInputs,
    conflictBehavior: 'replace' as const
  }) as const;

export function useDataTablePageHotkeys() {
  const hasConnectionIssue = useHasConnectionIssue();
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const areTableShortcutsEnabled = !hasConnectionIssue && !isCommandPaletteOpen;
  const pageCapabilities = usePageCapabilitiesStore.getState;

  useHotkey(
    'Mod+F',
    () => runTableShortcut(() => pageCapabilities().dataTableFocusSearch?.()),
    tableHotkeyOptions(areTableShortcutsEnabled, false)
  );
  useHotkey(
    { key: ',', ctrl: true },
    () =>
      runTableShortcut(() =>
        pageCapabilities().dataTableTogglePageSizeSelector?.()
      ),
    tableHotkeyOptions(areTableShortcutsEnabled, true)
  );
  useHotkey(
    { key: 'M', ctrl: true },
    () =>
      runTableShortcut(() => pageCapabilities().openDataTablePageJumpDialog()),
    tableHotkeyOptions(areTableShortcutsEnabled, true)
  );
}
