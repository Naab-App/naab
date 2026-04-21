import type { TextareaFieldProps } from '@/@types/components/common/form-fields/textarea-field';
import type { FieldPath, FieldValues } from 'react-hook-form';
import {
  ControlledFormField,
  getControlledFieldPropsWithRef
} from '@/components/common/form-fields/controlled-form-field';
import { Textarea } from '@/components/ui/textarea';

export type { TextareaFieldProps } from '@/@types/components/common/form-fields/textarea-field';

export function TextareaField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>(props: TextareaFieldProps<TFieldValues, TName>) {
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
    ...textareaProps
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
        <Textarea
          {...textareaProps}
          {...getControlledFieldPropsWithRef(field, {
            disabled,
            ref: inputRef
          })}
        />
      )}
    </ControlledFormField>
  );
}
