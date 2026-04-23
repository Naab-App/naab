import { useEffect, useMemo } from 'react';
import { KeyboardIcon } from '@phosphor-icons/react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { ShortcutRow } from '@/components/dialogts/core/keyboard-shortcuts-dialog/shortcut-row';
import { IconButton } from '@/components/ui/icon-button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useIsBigCalendarPage } from '@/hooks/core/is-big-calendar-page';
import { useIsTablePage } from '@/hooks/core/is-table-page';
import { useIsTeethDiagramPage } from '@/hooks/core/is-teeth-diagram-page';
import { useConnectionStore } from '@/stores/connection';
import { useDialogsStore } from '@/stores/dialogs/store';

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
        keys: ['ctrl', '/']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.toggleSidebar',
        keys: ['ctrl', 'D']
      }
      // {
      //   labelKey: 'keyboardShortcuts.shortcuts.toggleTheme',
      //   keys: ['ctrl', 'M']
      // }
    ]
  },
  {
    titleKey: 'keyboardShortcuts.groups.actions',
    shortcuts: [
      {
        labelKey: 'keyboardShortcuts.shortcuts.addPatient',
        keys: ['ctrl', 'P']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.switchClinic',
        keys: ['ctrl', 'O']
      },
      {
        labelKey: 'keyboardShortcuts.shortcuts.recordSession',
        keys: ['ctrl', 'B']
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
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const open = () => openFn('keyboardShortcuts');
  const close = () => closeFn('keyboardShortcuts');
  const hasConnectionIssue = useConnectionStore((state) =>
    Boolean(state.issue)
  );
  const isTablePage = useIsTablePage();
  const isBigCalendarPage = useIsBigCalendarPage();
  const isTeethDiagramPage = useIsTeethDiagramPage();
  const isAppearanceSettingsTab = useRouterState({
    select: (state) =>
      state.location.pathname === '/settings' &&
      new URLSearchParams(state.location.searchStr).get('tab') === 'appearance'
  });
  const isAuthRoute = useRouterState({
    select: (state) =>
      state.matches.some(
        (match) =>
          match.routeId === '/_auth' || match.routeId.startsWith('/_auth/')
      )
  });
  const isPatientDetailPage = useRouterState({
    select: (state) =>
      state.matches.some(
        (match) => match.routeId === '/_app/patients_/$patientId'
      )
  });
  const areGlobalShortcutsEnabled =
    !isAuthRoute && !hasConnectionIssue && !isCommandPaletteOpen;
  const isKeyboardShortcutsDialogHotkeyEnabled =
    areGlobalShortcutsEnabled && !isPatientDetailPage;
  const visibleGroups = useMemo(() => {
    const groups = [...SHORTCUT_GROUPS];
    if (isTablePage) groups.push(TABLE_SHORTCUT_GROUP);

    return groups;
  }, [isTablePage]);

  useEffect(() => {
    if (!isAuthRoute) {
      return;
    }

    useDialogsStore.getState().close('keyboardShortcuts');
  }, [isAuthRoute]);

  useEffect(() => {
    if (!isPatientDetailPage) {
      return;
    }

    useDialogsStore.getState().close('keyboardShortcuts');
  }, [isPatientDetailPage]);

  useHotkey(
    { key: '/', ctrl: true },
    () => {
      useDialogsStore.getState().toggle('keyboardShortcuts');
    },
    {
      enabled: isKeyboardShortcutsDialogHotkeyEnabled,
      preventDefault: true,
      ignoreInputs: true
    }
  );

  useHotkey(
    { key: 'O', ctrl: true },
    () => {
      useDialogsStore.getState().close('keyboardShortcuts');
      navigate({ to: '/select-clinic' });
    },
    {
      enabled: areGlobalShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: true
    }
  );

  // useHotkey(
  //   { key: 'M', ctrl: true },
  //   () => {
  //     const currentTheme = useUserPreferencesStore.getState().appearance.theme;
  //     if (currentTheme === 'light') {
  //       setTheme('dark');
  //     } else if (currentTheme === 'dark') {
  //       setTheme('light');
  //     } else {
  //       const systemPrefersDark = window.matchMedia(
  //         '(prefers-color-scheme: dark)'
  //       ).matches;
  //       setTheme(systemPrefersDark ? 'light' : 'dark');
  //     }
  //   },
  //   {
  //     enabled: areGlobalShortcutsEnabled,
  //     preventDefault: true,
  //     ignoreInputs: true
  //   }
  // );

  useHotkey(
    { key: 'P', ctrl: true },
    () => {
      useDialogsStore.getState().close('keyboardShortcuts');
      useDialogsStore.getState().open('addPatient');
    },
    {
      enabled: areGlobalShortcutsEnabled,
      preventDefault: true,
      ignoreInputs: false
    }
  );

  if (isAuthRoute || isPatientDetailPage) {
    return null;
  }

  return (
    <>
      {!isTablePage &&
        !isBigCalendarPage &&
        !isTeethDiagramPage &&
        !isAppearanceSettingsTab && (
          <IconButton
            variant="outline"
            size="equal"
            icon={KeyboardIcon}
            iconProps={{ className: 'size-5', weight: 'duotone' }}
            aria-label={t('keyboardShortcuts.button.tooltip')}
            aria-keyshortcuts="Ctrl+/"
            tooltip={
              <span className="flex items-center gap-1.5 py-1 ps-2 pe-1">
                {t('keyboardShortcuts.button.tooltip')}
                <KbdGroup>
                  <Kbd keyId="mod" />
                  <Kbd keyId="/" />
                </KbdGroup>
              </span>
            }
            tooltipContentProps={{
              side: 'top',
              sideOffset: 8,
              viewportClassName: '!p-0'
            }}
            className="hidden md:inline-flex xl:fixed end-4 bottom-4 z-40 size-10 rounded-full shadow-lg hover:shadow-xl transition-shadow"
            onClick={open}
          />
        )}
      <DialogWrapper
        open={isOpen}
        onOpenChange={(openState) => !openState && close()}
        title={t('keyboardShortcuts.title')}
        icon={KeyboardIcon}
        maxWidth="md:max-w-[480px]"
        showCloseButton={true}
        hideFooter={true}
        footerHint={
          <span className="inline-flex items-center gap-1.5">
            {t('keyboardShortcuts.hint')}
            <KbdGroup>
              <Kbd keyId="mod" variant="outline" size="sm" />
              <Kbd keyId="/" variant="outline" size="sm" />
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
