import type { ReactNode } from 'react';
import type { TranslationKey } from '@/@types/integrations/i18n/key';
import { useTranslation } from 'react-i18next';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';

export interface FormFieldShellProps {
  label?: ReactNode;
  labelI18nKey?: TranslationKey;
  required?: boolean;
  itemClassName?: string;
  labelClassName?: string;
  children: ReactNode;
}

export function FormFieldShell(props: FormFieldShellProps) {
  const { t } = useTranslation();
  const labelContent: ReactNode = props.labelI18nKey
    ? String(t(props.labelI18nKey))
    : props.label;

  return (
    <FormItem className={props.itemClassName}>
      {labelContent != null && labelContent !== '' ? (
        <FormLabel required={props.required} className={props.labelClassName}>
          {labelContent}
        </FormLabel>
      ) : null}
      <FormControl>{props.children}</FormControl>
      <FormMessage />
    </FormItem>
  );
}
