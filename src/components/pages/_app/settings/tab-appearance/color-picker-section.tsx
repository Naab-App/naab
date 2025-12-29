import { CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { cn } from '@/utils/common';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string) => void;
}

interface ColorPickerSectionComponentProps {
  props: ColorPickerSectionProps;
}

export function ColorPickerSection(props: ColorPickerSectionComponentProps) {
  const pickerProps = props.props;
  const { t } = useTranslation();

  const sectionProps = {
    title: t('settings.appearance.systemColor.title'),
    description: t('settings.appearance.systemColor.description')
  };

  return (
    <AppearanceSection props={sectionProps}>
      <div className="flex items-center gap-x-2">
        {COLOR_OPTIONS.map((color) => {
          const isSelected = pickerProps.value === color.value;
          return (
            <button
              key={color.value}
              type="button"
              onClick={() => pickerProps.onChange(color.value)}
              className={cn(
                'size-8 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer',
                'hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background-base',
                isSelected && 'ring-2 ring-offset-2 ring-offset-background-base'
              )}
              style={{
                backgroundColor: color.value,
                ['--tw-ring-color' as string]: color.value
              }}
              title={color.label}
            >
              {isSelected && (
                <CheckIcon className="size-4 text-white" weight="bold" />
              )}
            </button>
          );
        })}
      </div>
    </AppearanceSection>
  );
}
