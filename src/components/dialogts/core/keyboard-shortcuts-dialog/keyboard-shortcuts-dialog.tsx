import { useMemo } from 'react';
import { KeyboardIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { ShortcutRow } from '@/components/dialogts/core/keyboard-shortcuts-dialog/shortcut-row';
import { IconButton } from '@/components/ui/icon-button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useKeyboardShortcut } from '@/hooks/core/keyboard-shortcuts';
import { useIsBigCalendarPage } from '@/hooks/core/use-is-big-calendar-page';
import { useIsTablePage } from '@/hooks/core/use-is-table-page';
import { useIsTeethDiagramPage } from '@/hooks/core/use-is-teeth-diagram-page';
import { useDialogsStore } from '@/stores/dialogs/store';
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
        labelKey: 'keyboardShortcuts.shortcuts.addPatient',
        keys: ['ctrl', 'shift', 'P']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.switchClinic',
        keys: ['ctrl', 'O']
      }
    ]
  }
];

const TABLE_SHORTCUT_GROUP: ShortcutGroup = {
  titleKey: 'keyboardShortcuts.groups.tables',
  shortcuts: [
    {
      labelKey: 'keyboardShortcuts.shortcuts.focusTableSearch',
      keys: ['ctrl', 'F']
    }
  ]
};

export function KeyboardShortcutsDialog() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isOpen = useDialogsStore((state) => state.isOpen('keyboardShortcuts'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const open = () => openFn('keyboardShortcuts');
  const close = () => closeFn('keyboardShortcuts');
  const setTheme = useUserPreferencesStore((store) => store.setTheme);
  const isTablePage = useIsTablePage();
  const isBigCalendarPage = useIsBigCalendarPage();
  const isTeethDiagramPage = useIsTeethDiagramPage();
  const visibleGroups = useMemo(
    () =>
      isTablePage
        ? [...SHORTCUT_GROUPS, TABLE_SHORTCUT_GROUP]
        : SHORTCUT_GROUPS,
    [isTablePage]
  );

  useKeyboardShortcut({
    id: 'global.keyboard-shortcuts-dialog',
    key: '.',
    ctrl: true,
    preventDefault: true,
    global: true,
    handler: () => useDialogsStore.getState().toggle('keyboardShortcuts')
  });

  useKeyboardShortcut({
    id: 'global.switch-clinic',
    key: 'o',
    ctrl: true,
    preventDefault: true,
    global: true,
    handler: () => {
      useDialogsStore.getState().close('keyboardShortcuts');
      navigate({ to: '/select-clinic' });
    }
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
        const systemPrefersDark = window.matchMedia(
          '(prefers-color-scheme: dark)'
        ).matches;
        setTheme(systemPrefersDark ? 'light' : 'dark');
      }
    }
  });

  useKeyboardShortcut({
    id: 'global.add-patient',
    key: 'p',
    ctrl: true,
    shift: true,
    preventDefault: true,
    global: true,
    handler: () => {
      useDialogsStore.getState().close('keyboardShortcuts');
      useDialogsStore.getState().open('addPatient');
    }
  });

  return (
    <>
      {!isTablePage && !isBigCalendarPage && !isTeethDiagramPage && (
        <IconButton
          variant="outline"
          size="equal"
          icon={KeyboardIcon}
          iconProps={{ className: 'size-5', weight: 'duotone' }}
          tooltip={
            <span className="flex items-center gap-1.5">
              {t('keyboardShortcuts.button.tooltip')}
              <KbdGroup>
                <Kbd keyId="mod" />
                <Kbd keyId="." />
              </KbdGroup>
            </span>
          }
          tooltipContentProps={{ side: 'top', sideOffset: 8 }}
          className="hidden md:inline-flex xl:fixed end-4 bottom-4 z-40 size-10 rounded-full shadow-lg hover:shadow-xl transition-shadow"
          onClick={open}
        />
      )}
      <DialogWrapper
        open={isOpen}
        onOpenChange={(openState) => !openState && close()}
        title={t('keyboardShortcuts.title')}
        icon={KeyboardIcon}
        maxWidth="sm:max-w-[480px]"
        showCloseButton={true}
        hideFooter={true}
        footerHint={
          <span className="inline-flex items-center gap-1.5">
            {t('keyboardShortcuts.hint')}
            <KbdGroup>
              <Kbd keyId="mod" variant="outline" size="sm" />
              <Kbd keyId="." variant="outline" size="sm" />
            </KbdGroup>
          </span>
        }
      >
        <ScrollArea className="max-h-[60vh]">
          <div className="px-6 py-0">
            {visibleGroups.map((group, groupIndex) => (
              <div
                key={group.titleKey}
                className={groupIndex > 0 ? 'mt-6' : undefined}
              >
                <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-1">
                  {t(group.titleKey)}
                </h3>
                <div className="divide-y divide-border-subtle">
                  {group.shortcuts.map((shortcut) => (
                    <ShortcutRow
                      key={shortcut.labelKey}
                      shortcutRow={{
                        label: t(shortcut.labelKey),
                        keys: shortcut.keys
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogWrapper>
    </>
  );
}
