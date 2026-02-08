import { useTranslation } from 'react-i18next';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';

interface ClinicNameInputProps {
  createClinic: CreateClinicHook;
}

export function ClinicNameInput(props: ClinicNameInputProps) {
  const { t } = useTranslation();

  return (
    <FormField
      control={props.createClinic.form.control}
      name="clinicName"
      render={({ field }) => (
        <FormItem className="flex flex-col gap-y-2">
          <FormLabel required className="text-sm font-medium text-text-secondary">
            {t('createClinic.form.label')}
          </FormLabel>
          <FormControl>
            <Input
              {...field}
              ref={(element) => {
                props.createClinic.inputRef.current = element;
                field.ref(element);
              }}
              placeholder={t('createClinic.form.placeholder')}
              size="xl"
              autoFocus
              autoComplete="off"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
