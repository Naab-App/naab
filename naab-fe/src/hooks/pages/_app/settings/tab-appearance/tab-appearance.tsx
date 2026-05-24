import { Fragment, useMemo, type ReactNode } from 'react';
import {
  BugIcon,
  CalendarCheckIcon,
  DatabaseIcon,
  DevicesIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyboardIcon,
  ProhibitIcon,
  ReceiptIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { BooleanAppearanceOptionSection } from '@/components/pages/_app/settings/tab-appearance/boolean-appearance-option-section';
import { CalendarZoomSection } from '@/components/pages/_app/settings/tab-appearance/calendar-zoom-section';
import { ColorPickerSection } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-section';
import { FontSizeSection } from '@/components/pages/_app/settings/tab-appearance/font-size-section';
import { LanguageSection } from '@/components/pages/_app/settings/tab-appearance/language-section';
import { SidebarSection } from '@/components/pages/_app/settings/tab-appearance/sidebar-section';
import { UnsavedChangesSection } from '@/components/pages/_app/settings/tab-appearance/unsaved-changes-section';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';

const BOOLEAN_APPEARANCE_SECTIONS = {
  hideNumbers: {
    keyPrefix: 'settings.appearance.hideNumbers',
    trueValue: 'hidden',
    options: [
      { value: 'visible', Icon: EyeIcon },
      { value: 'hidden', Icon: EyeSlashIcon }
    ]
  },
  hideToothNumbers: {
    keyPrefix: 'settings.appearance.toothNumbers',
    trueValue: 'hidden',
    options: [
      { value: 'visible', Icon: EyeIcon },
      { value: 'hidden', Icon: EyeSlashIcon }
    ]
  },
  commandPaletteOnType: {
    keyPrefix: 'settings.appearance.commandPaletteOnType',
    trueValue: 'enabled',
    options: [
      { value: 'enabled', Icon: KeyboardIcon },
      { value: 'disabled', Icon: ProhibitIcon }
    ]
  },
  queryPersistenceDisabled: {
    keyPrefix: 'settings.appearance.queryPersistence',
    trueValue: 'disabled',
    options: [
      { value: 'enabled', Icon: DatabaseIcon },
      { value: 'disabled', Icon: ProhibitIcon }
    ]
  },
  showQueryDevtools: {
    keyPrefix: 'settings.appearance.queryDevtools',
    trueValue: 'shown',
    options: [
      { value: 'shown', Icon: BugIcon },
      { value: 'hidden', Icon: ProhibitIcon }
    ]
  },
  useVisits: {
    keyPrefix: 'settings.appearance.useVisits',
    trueValue: 'enabled',
    options: [
      { value: 'enabled', Icon: CalendarCheckIcon },
      { value: 'disabled', Icon: ReceiptIcon }
    ]
  },
  alwaysShowNumpad: {
    keyPrefix: 'settings.appearance.alwaysShowNumpad',
    trueValue: 'always',
    options: [
      { value: 'always', Icon: KeyboardIcon },
      { value: 'responsive', Icon: DevicesIcon }
    ]
  }
} as const;

type BooleanAppearanceSectionConfig =
  (typeof BOOLEAN_APPEARANCE_SECTIONS)[keyof typeof BOOLEAN_APPEARANCE_SECTIONS];

interface AppearanceSection {
  key: string;
  content: ReactNode;
}

function renderBooleanSection(
  section: BooleanAppearanceSectionConfig,
  value: boolean,
  onChange: (value: boolean) => void
) {
  return (
    <BooleanAppearanceOptionSection
      {...section}
      value={value}
      onChange={onChange}
    />
  );
}

export interface TabAppearancePropsHook {
  settings: SettingsHook;
}

export function useTabAppearance(props: TabAppearancePropsHook) {
  const { t } = useTranslation();
  const { isAbove } = useBreakpoint();
  const showSidebarPreference = isAbove('lg');
  const { settings } = props;

  const appearanceSections = useMemo((): AppearanceSection[] => {
    const sections: AppearanceSection[] = [
      {
        key: 'color',
        content: <ColorPickerSection settings={settings} />
      },
      {
        key: 'font-size',
        content: (
          <FontSizeSection
            value={settings.formState.fontSize}
            onChange={settings.handleFontSizeChange}
          />
        )
      },
      {
        key: 'language',
        content: (
          <LanguageSection
            value={settings.formState.language}
            onChange={settings.handleLanguageChange}
          />
        )
      },
      {
        key: 'hide-numbers',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.hideNumbers,
          settings.formState.hideNumbers,
          settings.handleHideNumbersChange
        )
      },
      {
        key: 'hide-tooth-numbers',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.hideToothNumbers,
          settings.formState.hideToothNumbers,
          settings.handleHideToothNumbersChange
        )
      },
      {
        key: 'command-palette-on-type',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.commandPaletteOnType,
          settings.formState.openCommandPaletteOnType,
          settings.handleOpenCommandPaletteOnTypeChange
        )
      },
      {
        key: 'query-persistence-disabled',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.queryPersistenceDisabled,
          settings.formState.queryPersistenceDisabled,
          settings.handleQueryPersistenceDisabledChange
        )
      },
      {
        key: 'show-query-devtools',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.showQueryDevtools,
          settings.formState.showQueryDevtools,
          settings.handleShowQueryDevtoolsChange
        )
      },
      {
        key: 'calendar-zoom',
        content: (
          <CalendarZoomSection
            value={settings.formState.calendarZoom}
            onChange={settings.handleCalendarZoomChange}
          />
        )
      },
      {
        key: 'use-visits',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.useVisits,
          settings.formState.useVisits,
          settings.handleUseVisitsChange
        )
      },
      {
        key: 'unsaved-changes',
        content: (
          <UnsavedChangesSection
            value={settings.formState.unsavedChangesBehaviour}
            onChange={settings.handleUnsavedChangesBehaviourChange}
          />
        )
      },
      {
        key: 'always-show-numpad',
        content: renderBooleanSection(
          BOOLEAN_APPEARANCE_SECTIONS.alwaysShowNumpad,
          settings.formState.alwaysShowNumpad,
          settings.handleAlwaysShowNumpadChange
        )
      }
    ];

    if (showSidebarPreference) {
      sections.push({
        key: 'sidebar',
        content: (
          <SidebarSection
            value={settings.formState.sidebar}
            onChange={settings.handleSidebarChange}
          />
        )
      });
    }

    return sections;
  }, [settings, showSidebarPreference]);

  return {
    t,
    settings,
    appearanceSections
  };
}
