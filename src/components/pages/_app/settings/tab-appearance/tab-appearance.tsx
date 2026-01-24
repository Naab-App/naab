import { useTranslation } from 'react-i18next';

import { ColorPickerSection } from './color-picker-section';
import { FontSizeSection } from './font-size-section';
import { LanguageSection } from './language-section';
import { ThemeModeSection } from './theme-mode-section';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import type { SettingsHook } from '@/hooks/pages/_app/settings';

interface TabAppearanceProps {
  settings: SettingsHook;
}

export function TabAppearance(props: TabAppearanceProps) {
  const { t } = useTranslation();
  const isDirty = props.settings.isDirty;
  const isSaving = props.settings.isSaving;
  return (
    <div className="flex flex-col px-2.5 md:px-6">
      <ColorPickerSection
        value={props.settings.formState.primaryColor}
        onChange={props.settings.handlePrimaryColorChange}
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
      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 md:gap-3 py-3 md:py-6">
        {isDirty && (
          <Button
            variant="ghost"
            size="lg"
            className="w-full sm:w-auto h-8 md:h-10 text-xs md:text-sm"
            onClick={props.settings.handleCancel}
            disabled={isSaving}
          >
            {t('settings.cancel')}
          </Button>
        )}
        <Button
          variant="primary"
          size="lg"
          className="w-full sm:w-auto h-8 md:h-10 text-xs md:text-sm"
          onClick={props.settings.handleSave}
          disabled={!isDirty || isSaving}
        >
          {t('settings.saveChanges')}
        </Button>
      </div>
    </div>
  );
}
