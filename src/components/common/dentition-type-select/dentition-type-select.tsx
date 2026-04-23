import { useMemo } from 'react';
import type { DentitionType } from '@/@types/common/components/dentition-type-select/dentition-type-select';
import { BabyIcon, UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type {
  CardSelectOption,
  CardSelectProps
} from '@/components/common/card-select/card-select';
import { CardSelect } from '@/components/common/card-select/card-select';

export type { DentitionType } from '@/@types/common/components/dentition-type-select/dentition-type-select';

type DentitionTypeSelectProps = Omit<
  CardSelectProps<DentitionType>,
  'options'
> & {
  translationPrefix?: string;
};

export function DentitionTypeSelect(props: DentitionTypeSelectProps) {
  const { t } = useTranslation();
  const { translationPrefix, ...cardSelectProps } = props;
  const prefix = translationPrefix ?? 'patients.addPatientDialog';

  const options: CardSelectOption<DentitionType>[] = useMemo(
    () => [
      {
        value: 'adult',
        label: t(`${prefix}.dentitionType.adult`),
        icon: UserIcon
      },
      {
        value: 'child',
        label: t(`${prefix}.dentitionType.child`),
        icon: BabyIcon
      }
    ],
    [t, prefix]
  );

  return (
    <CardSelect {...cardSelectProps} options={options} defaultValue="adult" />
  );
}
