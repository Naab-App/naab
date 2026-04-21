import type { PhoneFieldProps } from '@/@types/components/common/form-fields/phone-field';
import type { FieldPath, FieldValues } from 'react-hook-form';
import {
  ControlledFormField,
  getControlledFieldProps
} from '@/components/common/form-fields/controlled-form-field';
import { PhoneInput } from '@/components/common/phone-input';

export type { PhoneFieldProps } from '@/@types/components/common/form-fields/phone-field';

export function PhoneField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(props: PhoneFieldProps<TFieldValues, TName>) {
  const {
    control,
    disabled,
    itemClassName,
    label,
    labelClassName,
    labelI18nKey,
    name,
    required,
    ...phoneInputProps
  } = props;

  return (
    <ControlledFormField
      control={control}
      name={name}
      label={label}
      labelI18nKey={labelI18nKey}
      required={required}
      itemClassName={itemClassName}
      labelClassName={labelClassName}
    >
      {(field) => (
        <PhoneInput
          {...phoneInputProps}
          {...getControlledFieldProps(field, disabled)}
        />
      )}
    </ControlledFormField>
  );
}
