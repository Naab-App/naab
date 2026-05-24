import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { useUnsavedChangesSection } from '@/hooks/pages/_app/settings/tab-appearance/unsaved-changes-section';
import type { UnsavedChangesBehaviour } from '@/stores/user-preferences';

interface UnsavedChangesSectionProps {
  value: UnsavedChangesBehaviour;
  onChange: (behaviour: UnsavedChangesBehaviour) => void;
}

export function UnsavedChangesSection(props: UnsavedChangesSectionProps) {
  const unsavedChangesSection = useUnsavedChangesSection(props);

  return (
    <SettingsDescriptionRow
      title={unsavedChangesSection.t(
        'settings.appearance.unsavedChangesBehaviour.title'
      )}
      description={unsavedChangesSection.t(
        'settings.appearance.unsavedChangesBehaviour.description'
      )}
      descriptionMobile={unsavedChangesSection.t(
        'settings.appearance.unsavedChangesBehaviour.descriptionMobile'
      )}
    >
      <AppearanceOptionPicker
        value={props.value}
        onValueChange={unsavedChangesSection.handleValueChange}
        options={unsavedChangesSection.options}
      />
    </SettingsDescriptionRow>
  );
}
