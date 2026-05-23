import type { CardSelectProps } from '@/@types/common/components/card-select/card-select';

export type Gender = 'male' | 'female';

export const GENDER_VALUES = ['male', 'female'] as const satisfies readonly Gender[];

export type GenderSelectProps = Omit<CardSelectProps<Gender>, 'options'>;
