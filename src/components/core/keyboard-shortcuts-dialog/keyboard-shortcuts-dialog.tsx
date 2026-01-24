import { KeyboardIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { ShortcutRow } from './shortcut-row';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useKeyboardShortcut } from '@/hooks/core/keyboard-shortcuts';
import { useKeyboardShortcutsDialogStore } from '@/stores/keyboard-shortcuts-dialog';
import { useSwitchClinicModalStore } from '@/stores/switch-clinic-modal';
import { useUserPreferencesStore } from '@/stores/user-preferences';

interface ShortcutGroup {
  titleKey: string;
  shortcuts: Array<{
    labelKey: string;
    keys: string[];
  }>;
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    titleKey: 'keyboardShortcuts.groups.general',
    shortcuts: [
      {
        labelKey: 'keyboardShortcuts.shortcuts.openSearch',
        keys: ['ctrl', 'K']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.openKeyboardShortcuts',
        keys: ['ctrl', '.']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.toggleTheme',
        keys: ['ctrl', 'M']
      }
    ]
  },
  {
    titleKey: 'keyboardShortcuts.groups.actions',
    shortcuts: [
      {
        labelKey: 'keyboardShortcuts.shortcuts.createTreatmentPlan',
        keys: ['ctrl', 'I']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.switchClinic',
        keys: ['ctrl', 'O']
      }
    ]
  }
];

export function KeyboardShortcutsDialog() {
  const { t } = useTranslation();
  const isOpen = useKeyboardShortcutsDialogStore((state) => state.isOpen);
  const close = useKeyboardShortcutsDialogStore((state) => state.close);
  const setTheme = useUserPreferencesStore((store) => store.setTheme);

  useKeyboardShortcut({
    id: 'global.keyboard-shortcuts-dialog',
    key: '.',
    ctrl: true,
    preventDefault: true,
    global: true,
    handler: () => useKeyboardShortcutsDialogStore.getState().toggle()
  });

  useKeyboardShortcut({
    id: 'global.switch-clinic',
    key: 'o',
    ctrl: true,
    preventDefault: true,
    global: true,
    handler: () => useSwitchClinicModalStore.getState().toggle()
  });

  useKeyboardShortcut({
    id: 'global.toggle-theme',
    key: 'm',
    ctrl: true,
    preventDefault: true,
    global: true,
    handler: () => {
      const currentTheme = useUserPreferencesStore.getState().appearance.theme;
      if (currentTheme === 'light') {
        setTheme('dark');
      } else if (currentTheme === 'dark') {
        setTheme('light');
      } else {
        // On "system" theme, detect actual system preference and switch to opposite
        const systemPrefersDark = window.matchMedia(
          '(prefers-color-scheme: dark)'
        ).matches;
        setTheme(systemPrefersDark ? 'light' : 'dark');
      }
    }
  });

  const footerHint = (
    <span className="inline-flex items-center gap-1.5">
      {t('keyboardShortcuts.hint')}
      <KbdGroup>
        <Kbd variant="outline" size="sm">
          Ctrl
        </Kbd>
        <Kbd variant="outline" size="sm">
          .
        </Kbd>
      </KbdGroup>
    </span>
  );

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={(open) => !open && close()}
      title={t('keyboardShortcuts.title')}
      icon={KeyboardIcon}
      maxWidth="sm:max-w-[480px]"
      showCloseButton={true}
      hideFooter={true}
      footerHint={footerHint}
    >
      <ScrollArea className="max-h-[60vh]">
        <div className="px-6 py-0">
          {SHORTCUT_GROUPS.map((group, groupIndex) => (
            <div
              key={group.titleKey}
              className={groupIndex > 0 ? 'mt-6' : undefined}
            >
              <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">
                {t(group.titleKey as never)}
              </h3>
              <div className="divide-y divide-border-subtle">
                {group.shortcuts.map((shortcut) => (
                  <ShortcutRow
                    key={shortcut.labelKey}
                    label={t(shortcut.labelKey as never)}
                    keys={shortcut.keys}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </DialogWrapper>
  );
}
