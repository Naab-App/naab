import { useMemo } from 'react';
import { BabyIcon, UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { CardSelectOption } from '@/components/common/card-select/card-select';
import { CardSelect } from '@/components/common/card-select/card-select';

export type DentitionType = 'adult' | 'child';

interface DentitionTypeSelectProps {
  value?: DentitionType | null;
  onChange?: (value: DentitionType) => void;
  disabled?: boolean;
  className?: string;
  error?: boolean;
  translationPrefix?: string;
}

export function DentitionTypeSelect(props: DentitionTypeSelectProps) {
  const { t } = useTranslation();
  const prefix = props.translationPrefix ?? 'patients.addPatientDialog';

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
    <CardSelect
      options={options}
      value={props.value}
      defaultValue="adult"
      onChange={props.onChange}
      disabled={props.disabled}
      className={props.className}
      error={props.error}
    />
  );
}
