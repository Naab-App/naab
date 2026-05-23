import type { GenderSelectProps } from '@/@types/common/components/gender-select/gender-select';
import { CardSelect } from '@/components/common/card-select';
import { useGenderSelect } from '@/hooks/common/gender-select';

export function GenderSelect(props: GenderSelectProps) {
  const options = useGenderSelect();

  return <CardSelect {...props} options={options} />;
}
