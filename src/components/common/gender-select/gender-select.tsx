import { useMemo } from 'react';
import { GenderFemaleIcon, GenderMaleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { CardSelectOption } from '@/components/common/card-select/card-select';
import { CardSelect } from '@/components/common/card-select/card-select';

type Gender = 'male' | 'female';

interface GenderSelectProps {
  value?: Gender | null;
  onChange?: (value: Gender) => void;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export function GenderSelect(props: GenderSelectProps) {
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

  return (
    <CardSelect
      options={genderOptions}
      value={props.value}
      defaultValue="male"
      onChange={props.onChange}
      disabled={props.disabled}
      className={props.className}
      error={props.error}
    />
  );
}
