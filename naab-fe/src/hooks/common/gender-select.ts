import type { CardSelectOption } from '@/@types/common/components/card-select/card-select';
import { GENDER_VALUES, type Gender } from '@/@types/common/components/gender-select/gender-select';
import { GenderFemaleIcon, GenderMaleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

const GENDER_ICON = {
  male: GenderMaleIcon,
  female: GenderFemaleIcon
} as const;

export function useGenderSelect(): CardSelectOption<Gender>[] {
  const { t } = useTranslation();

  return GENDER_VALUES.map((value) => ({
    value,
    label: t(`patients.patientDialog.gender.${value}`),
    icon: GENDER_ICON[value]
  }));
}
