import {
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
  useForm as useReactHookForm
} from 'react-hook-form';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

export function useAppForm<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
  TTransformedValues extends FieldValues | undefined = TFieldValues
>(
  props?: UseFormProps<TFieldValues, TContext, TTransformedValues>
): UseFormReturn<TFieldValues, TContext, TTransformedValues> {
  return useReactHookForm({
    ...props,
    shouldFocusError: props?.shouldFocusError ?? canAutoFocus()
  });
}

export type { FieldValues, UseFormProps, UseFormReturn } from 'react-hook-form';
