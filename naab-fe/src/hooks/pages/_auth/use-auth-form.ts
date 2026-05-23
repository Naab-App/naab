import { useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { ZodType } from 'zod';

interface UseAuthFormOptions<T extends FieldValues> {
  createSchema: (translate: TFunction) => ZodType<T>;
  defaultValues: T;
}

export function useAuthForm<T extends FieldValues>(
  options: UseAuthFormOptions<T>
) {
  const { t } = useTranslation();
  const formSchema = useMemo(
    () => options.createSchema(t),
    [options.createSchema, t]
  );

  return useForm<T>({
    defaultValues: options.defaultValues,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
}
