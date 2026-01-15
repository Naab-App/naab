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

interface TabAppearanceComponentProps {
  props: TabAppearanceProps;
}

export function TabAppearance(props: TabAppearanceComponentProps) {
  const tabProps = props.props;
  const { t } = useTranslation();

  const isDirty = tabProps.settings.isDirty;
  const isSaving = tabProps.settings.isSaving;

  const colorPickerProps = {
    value: tabProps.settings.formState.primaryColor,
    onChange: tabProps.settings.handlePrimaryColorChange
  };

  const fontSizeProps = {
    value: tabProps.settings.formState.fontSize,
    onChange: tabProps.settings.handleFontSizeChange
  };

  const languageProps = {
    value: tabProps.settings.formState.language,
    onChange: tabProps.settings.handleLanguageChange
  };

  const themeModeProps = {
    value: tabProps.settings.formState.theme,
    onChange: tabProps.settings.handleThemeChange
  };

  return (
    <div className="flex flex-col px-4 md:px-6">
      <ColorPickerSection props={colorPickerProps} />
      <Separator />
      <FontSizeSection props={fontSizeProps} />
      <Separator />
      <LanguageSection props={languageProps} />
      <Separator />
      <ThemeModeSection props={themeModeProps} />
      <Separator />
      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 py-4 md:py-6">
        {isDirty && (
          <Button
            variant="ghost"
            size="lg"
            className="w-full sm:w-auto"
            onClick={tabProps.settings.handleCancel}
            disabled={isSaving}
          >
            {t('settings.cancel')}
          </Button>
        )}
        <Button
          variant="primary"
          size="lg"
          className="w-full sm:w-auto"
          onClick={tabProps.settings.handleSave}
          disabled={!isDirty || isSaving}
        >
          {t('settings.saveChanges')}
        </Button>
      </div>
    </div>
  );
}
