import { useHotkey } from '@tanstack/react-hotkeys';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

interface SidebarToggleHotkeyProps {
  sidebar: SidebarHook;
}

export function useSidebarToggleHotkey(props: SidebarToggleHotkeyProps) {
  useHotkey(
    'Mod+B',
    (event: KeyboardEvent) => {
      if (event.isComposing || props.sidebar.isMobile) {
        return;
      }

      event.preventDefault();
      props.sidebar.toggleWithHotkey();
    },
    {
      preventDefault: true,
      ignoreInputs: false
    }
  );
}
