import { Fragment } from 'react';
import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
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
import { Form } from '@/components/common/form-wrapper';
import { BooleanAppearanceOptionSection } from '@/components/pages/_app/settings/tab-appearance/boolean-appearance-option-section';
import { CalendarZoomSection } from '@/components/pages/_app/settings/tab-appearance/calendar-zoom-section';
import { ColorPickerSection } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-section';
import { FontSizeSection } from '@/components/pages/_app/settings/tab-appearance/font-size-section';
import { LanguageSection } from '@/components/pages/_app/settings/tab-appearance/language-section';
import { SidebarSection } from '@/components/pages/_app/settings/tab-appearance/sidebar-section';
import { UnsavedChangesSection } from '@/components/pages/_app/settings/tab-appearance/unsaved-changes-section';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';
import { cn } from '@/utils/common/cn';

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

interface TabAppearanceProps {
  settings: SettingsHook;
}

export function TabAppearance(props: TabAppearanceProps) {
  const { settings } = props;
  const { t } = useTranslation();
  const { isAbove } = useBreakpoint();
  const showSidebarPreference = isAbove('lg');
  const appearanceSections = [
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
    ...(!ENFORCE_ENGLISH_ONLY
      ? [
          {
            key: 'language',
            content: (
              <LanguageSection
                value={settings.formState.language}
                onChange={settings.handleLanguageChange}
              />
            )
          }
        ]
      : []),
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
    },
    ...(showSidebarPreference
      ? [
          {
            key: 'sidebar',
            content: (
              <SidebarSection
                value={settings.formState.sidebar}
                onChange={settings.handleSidebarChange}
              />
            )
          }
        ]
      : [])
  ];

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <Form
          form={settings.form}
          onSubmit={settings.submitAppearanceForm}
          className="flex h-full min-h-0 flex-col"
        >
          <div
            className={cn(
              'min-h-0 flex-1 overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_[data-slot=tabs-trigger]]:focus-visible:ring-0 [&_[data-slot=tabs-trigger]]:focus-visible:ring-offset-0',
              'ps-[1.375rem] pe-4 md:ps-4 md:pe-[1.375rem]'
            )}
          >
            <div className="flex min-w-[42rem] shrink-0 flex-col">
              {appearanceSections.map((section, index) => (
                <Fragment key={section.key}>
                  {index > 0 && <Separator />}
                  {section.content}
                </Fragment>
              ))}
            </div>
          </div>
          <div className="shrink-0 w-full border-t border-border-default bg-background-base py-3 overflow-hidden transition-[background-color] duration-300">
            <div
              className={cn(
                'flex flex-row flex-wrap items-center justify-end gap-3',
                'ps-[1.375rem] pe-4 md:ps-4 md:pe-[1.375rem]'
              )}
            >
              {settings.isDirty && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lgTall"
                  className="w-auto max-w-full"
                  onClick={settings.handleCancel}
                  disabled={settings.isSaving}
                >
                  {t('settings.cancel')}
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                size="lgTall"
                className="w-auto max-w-full"
                disabled={!settings.isDirty}
                loading={settings.isSaving}
              >
                {t('settings.saveChanges')}
              </Button>
            </div>
          </div>
        </Form>
      </div>
      {settings.unsavedChangesDialog}
    </>
  );
}
