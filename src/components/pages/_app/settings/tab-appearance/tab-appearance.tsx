import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import {
  CalendarCheckIcon,
  DevicesIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyboardIcon,
  ProhibitIcon,
  ReceiptIcon,
  SparkleIcon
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
  commandPaletteOnType: {
    keyPrefix: 'settings.appearance.commandPaletteOnType',
    trueValue: 'enabled',
    options: [
      { value: 'enabled', Icon: KeyboardIcon },
      { value: 'disabled', Icon: ProhibitIcon }
    ]
  },
  reduceMotion: {
    keyPrefix: 'settings.appearance.reduceMotion',
    trueValue: 'reduced',
    options: [
      { value: 'enabled', Icon: SparkleIcon },
      { value: 'reduced', Icon: ProhibitIcon }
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
    <>
      <BooleanAppearanceOptionSection
        {...section}
        value={value}
        onChange={onChange}
      />
      <Separator />
    </>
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
              'flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_[data-slot=tabs-trigger]]:focus-visible:ring-0 [&_[data-slot=tabs-trigger]]:focus-visible:ring-offset-0',
              'ps-[1.375rem] pe-4 md:ps-4 md:pe-[1.375rem]'
            )}
          >
            <ColorPickerSection settings={settings} />
            <Separator />
            <FontSizeSection
              value={settings.formState.fontSize}
              onChange={settings.handleFontSizeChange}
            />
            <Separator />
            {!ENFORCE_ENGLISH_ONLY && (
              <>
                <LanguageSection
                  value={settings.formState.language}
                  onChange={settings.handleLanguageChange}
                />
                <Separator />
              </>
            )}
            {renderBooleanSection(
              BOOLEAN_APPEARANCE_SECTIONS.hideNumbers,
              settings.formState.hideNumbers,
              settings.handleHideNumbersChange
            )}
            {renderBooleanSection(
              BOOLEAN_APPEARANCE_SECTIONS.commandPaletteOnType,
              settings.formState.openCommandPaletteOnType,
              settings.handleOpenCommandPaletteOnTypeChange
            )}
            {renderBooleanSection(
              BOOLEAN_APPEARANCE_SECTIONS.reduceMotion,
              settings.formState.reduceMotion,
              settings.handleReduceMotionChange
            )}
            <CalendarZoomSection
              value={settings.formState.calendarZoom}
              onChange={settings.handleCalendarZoomChange}
            />
            <Separator />
            {renderBooleanSection(
              BOOLEAN_APPEARANCE_SECTIONS.useVisits,
              settings.formState.useVisits,
              settings.handleUseVisitsChange
            )}
            <UnsavedChangesSection
              value={settings.formState.unsavedChangesBehaviour}
              onChange={settings.handleUnsavedChangesBehaviourChange}
            />
            <Separator />
            {renderBooleanSection(
              BOOLEAN_APPEARANCE_SECTIONS.alwaysShowNumpad,
              settings.formState.alwaysShowNumpad,
              settings.handleAlwaysShowNumpadChange
            )}
            {showSidebarPreference && (
              <>
                <SidebarSection
                  value={settings.formState.sidebar}
                  onChange={settings.handleSidebarChange}
                />
                <Separator />
              </>
            )}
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
