import { ENFORCE_ENGLISH_ONLY } from '@/config/feature-flags';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { AlwaysShowNumpadSection } from '@/components/pages/_app/settings/tab-appearance/always-show-numpad-section';
import { CalendarZoomSection } from '@/components/pages/_app/settings/tab-appearance/calendar-zoom-section';
import { ColorPickerSection } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-section';
import { CommandPaletteOnTypeSection } from '@/components/pages/_app/settings/tab-appearance/command-palette-on-type-section';
import { FontSizeSection } from '@/components/pages/_app/settings/tab-appearance/font-size-section';
import { HideNumbersSection } from '@/components/pages/_app/settings/tab-appearance/hide-numbers-section';
import { LanguageSection } from '@/components/pages/_app/settings/tab-appearance/language-section';
import { ReduceMotionSection } from '@/components/pages/_app/settings/tab-appearance/reduce-motion-section';
import { SidebarSection } from '@/components/pages/_app/settings/tab-appearance/sidebar-section';
// import { ThemeModeSection } from '@/components/pages/_app/settings/tab-appearance/theme-mode-section';
import { UnsavedChangesSection } from '@/components/pages/_app/settings/tab-appearance/unsaved-changes-section';
import { UseVisitsSection } from '@/components/pages/_app/settings/tab-appearance/use-visits-section';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';
import { cn } from '@/utils/common/cn';

interface TabAppearanceProps {
  settings: SettingsHook;
}

export function TabAppearance(props: TabAppearanceProps) {
  const { t } = useTranslation();
  const { isAbove } = useBreakpoint();
  const showSidebarPreference = isAbove('lg');

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <Form
          form={props.settings.form}
          onSubmit={props.settings.submitAppearanceForm}
          className="flex h-full min-h-0 flex-col"
        >
          <div
            className={cn(
              'flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_[data-slot=tabs-trigger]]:focus-visible:ring-0 [&_[data-slot=tabs-trigger]]:focus-visible:ring-offset-0',
              'ps-[1.375rem] pe-4 md:ps-4 md:pe-[1.375rem]'
            )}
          >
            <ColorPickerSection settings={props.settings} />
            <Separator />
            <FontSizeSection
              value={props.settings.formState.fontSize}
              onChange={props.settings.handleFontSizeChange}
            />
            <Separator />
            {!ENFORCE_ENGLISH_ONLY && (
              <>
                <LanguageSection
                  value={props.settings.formState.language}
                  onChange={props.settings.handleLanguageChange}
                />
                <Separator />
              </>
            )}
            {/* <ThemeModeSection
          value={props.settings.formState.theme}
          onChange={props.settings.handleThemeChange}
        />
        <Separator /> */}
            <HideNumbersSection
              value={props.settings.formState.hideNumbers}
              onChange={props.settings.handleHideNumbersChange}
            />
            <Separator />
            <CommandPaletteOnTypeSection
              value={props.settings.formState.openCommandPaletteOnType}
              onChange={props.settings.handleOpenCommandPaletteOnTypeChange}
            />
            <Separator />
            <ReduceMotionSection
              value={props.settings.formState.reduceMotion}
              onChange={props.settings.handleReduceMotionChange}
            />
            <Separator />
            <CalendarZoomSection
              value={props.settings.formState.calendarZoom}
              onChange={props.settings.handleCalendarZoomChange}
            />
            <Separator />
            <UseVisitsSection
              value={props.settings.formState.useVisits}
              onChange={props.settings.handleUseVisitsChange}
            />
            <Separator />
            <UnsavedChangesSection
              value={props.settings.formState.unsavedChangesBehaviour}
              onChange={props.settings.handleUnsavedChangesBehaviourChange}
            />
            <Separator />
            <AlwaysShowNumpadSection
              value={props.settings.formState.alwaysShowNumpad}
              onChange={props.settings.handleAlwaysShowNumpadChange}
            />
            <Separator />
            {showSidebarPreference && (
              <>
                <SidebarSection
                  value={props.settings.formState.sidebar}
                  onChange={props.settings.handleSidebarChange}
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
              {props.settings.isDirty && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lgTall"
                  className="w-auto max-w-full"
                  onClick={props.settings.handleCancel}
                  disabled={props.settings.isSaving}
                >
                  {t('settings.cancel')}
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                size="lgTall"
                className="w-auto max-w-full"
                disabled={!props.settings.isDirty}
                loading={props.settings.isSaving}
              >
                {t('settings.saveChanges')}
              </Button>
            </div>
          </div>
        </Form>
      </div>
      {props.settings.unsavedChangesDialog}
    </>
  );
}
