import { useTranslation } from 'react-i18next';

import {
  FormControl,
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
    <props.createClinic.form.Field name="clinicName">
      {(field) => (
        <FormItem
          errors={field.state.meta.errors}
          className="flex flex-col gap-y-2"
        >
          <FormLabel
            required
            className="text-sm font-medium text-text-secondary"
          >
            {t('createClinic.form.label')}
          </FormLabel>
          <FormControl>
            <Input
              ref={(element) => {
                props.createClinic.inputRef.current = element;
              }}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              placeholder={t('createClinic.form.placeholder')}
              size="xl"
              autoFocus
              autoComplete="off"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    </props.createClinic.form.Field>
  );
}
