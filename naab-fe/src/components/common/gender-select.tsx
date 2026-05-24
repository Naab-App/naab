import type { Gender } from '@/@types/common/components/gender-select/gender-select';
import { GenderFemaleIcon, GenderMaleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CardSelect, type CardSelectProps } from '@/components/common/card-select';

export function GenderSelect(
  props: Omit<CardSelectProps<Gender>, 'options' | 'defaultValue'>
) {
  const { t } = useTranslation();

  return (
    <CardSelect
      {...props}
      defaultValue="male"
      options={[
        {
          value: 'male',
          label: t('patients.addPatientDialog.gender.male'),
          icon: GenderMaleIcon
        },
        {
          value: 'female',
          label: t('patients.addPatientDialog.gender.female'),
          icon: GenderFemaleIcon
        }
      ]}
    />
  );
}
