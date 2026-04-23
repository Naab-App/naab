import { useMemo } from 'react';
import type { Gender } from '@/@types/common/components/gender-select/gender-select';
import { GenderFemaleIcon, GenderMaleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type {
  CardSelectOption,
  CardSelectProps
} from '@/components/common/card-select/card-select';
import { CardSelect } from '@/components/common/card-select/card-select';

export function GenderSelect(props: Omit<CardSelectProps<Gender>, 'options'>) {
  const { t } = useTranslation();

  const genderOptions: CardSelectOption<Gender>[] = useMemo(
    () => [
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
    ],
    [t]
  );

  return <CardSelect {...props} options={genderOptions} defaultValue="male" />;
}
