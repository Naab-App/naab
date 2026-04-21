import type { InputFieldProps } from '@/@types/components/common/form-fields/input-field';
import type { FieldPath, FieldValues } from 'react-hook-form';
import {
  ControlledFormField,
  getControlledFieldPropsWithRef
} from '@/components/common/form-fields/controlled-form-field';
import { Input } from '@/components/ui/input';

export type { InputFieldProps } from '@/@types/components/common/form-fields/input-field';

export function InputField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(props: InputFieldProps<TFieldValues, TName>) {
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
        <Input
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
