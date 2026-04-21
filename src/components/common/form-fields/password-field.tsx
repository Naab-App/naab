import type { PasswordFieldProps } from '@/@types/components/common/form-fields/password-field';
import type { FieldPath, FieldValues } from 'react-hook-form';
import {
  ControlledFormField,
  getControlledFieldPropsWithRef
} from '@/components/common/form-fields/controlled-form-field';
import { PasswordInput } from '@/components/common/password-input/password-input';

export type { PasswordFieldProps } from '@/@types/components/common/form-fields/password-field';

export function PasswordField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(props: PasswordFieldProps<TFieldValues, TName>) {
  const {
    control,
    disabled,
    inputRef,
    itemClassName,
    label,
    labelClassName,
    labelI18nKey,
    name,
    required,
    ...inputProps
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
        <PasswordInput
          {...inputProps}
          {...getControlledFieldPropsWithRef(field, {
            disabled,
            ref: inputRef
          })}
        />
      )}
    </ControlledFormField>
  );
}
