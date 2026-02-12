import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useBreakpoint } from '@/hooks/common';
import type { SettingsHook } from '@/hooks/pages/_app/settings';

import { ColorPickerSection } from './color-picker-section';
import { CommandPaletteOnTypeSection } from './command-palette-on-type-section';
import { FontSizeSection } from './font-size-section';
import { HideNumbersSection } from './hide-numbers-section';
import { LanguageSection } from './language-section';
import { ReduceMotionSection } from './reduce-motion-section';
import { SidebarSection } from './sidebar-section';
import { ThemeModeSection } from './theme-mode-section';

interface TabAppearanceProps {
  settings: SettingsHook;
}

export function TabAppearance(props: TabAppearanceProps) {
  const { t } = useTranslation();
  const { isAbove } = useBreakpoint();
  const showSidebarPreference = isAbove('lg');
  return (
    <>
      <div className="flex flex-col max-md:ps-1.5 md:pe-1.5">
        <ColorPickerSection
          value={props.settings.formState.primaryColor}
          onChange={props.settings.handlePrimaryColorChange}
          foregroundOverride={props.settings.formState.foregroundOverride}
          onForegroundOverrideChange={
            props.settings.handleForegroundOverrideChange
          }
        />
        <Separator />
        <FontSizeSection
          value={props.settings.formState.fontSize}
          onChange={props.settings.handleFontSizeChange}
        />
        <Separator />
        <LanguageSection
          value={props.settings.formState.language}
          onChange={props.settings.handleLanguageChange}
        />
        <Separator />
        <ThemeModeSection
          value={props.settings.formState.theme}
          onChange={props.settings.handleThemeChange}
        />
        <Separator />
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
        {showSidebarPreference && (
          <>
            <SidebarSection
              value={props.settings.formState.sidebar}
              onChange={props.settings.handleSidebarChange}
            />
            <Separator />
          </>
        )}
        <div className="flex flex-col-reverse xl:flex-row items-center justify-end gap-3 py-6">
          {props.settings.isDirty && (
            <Button
              variant="ghost"
              size="lgp"
              className="w-full xl:w-auto"
              onClick={props.settings.handleCancel}
              disabled={props.settings.isSaving}
            >
              {t('settings.cancel')}
            </Button>
          )}
          <Button
            variant="primary"
            size="lgp"
            className="w-full xl:w-auto"
            onClick={props.settings.handleSave}
            disabled={!props.settings.isDirty}
            loading={props.settings.isSaving}
          >
            {t('settings.saveChanges')}
          </Button>
        </div>
      </div>
      {props.settings.unsavedChangesDialog}
    </>
  );
}
