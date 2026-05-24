import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';
import { useClinicNameInput } from '@/hooks/pages/_auth/create-clinic/clinic-name-input';

interface ClinicNameInputProps {
  createClinic: CreateClinicHook;
}

export function ClinicNameInput(props: ClinicNameInputProps) {
  const clinicNameInput = useClinicNameInput();

  return (
    <FormField
      control={props.createClinic.form.control}
      name="clinicName"
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-sm font-medium text-text-secondary">
            {clinicNameInput.label}
          </FormLabel>
          <FormControl>
            <Input
              {...field}
              ref={props.createClinic.mergeClinicNameInputRef(field.ref)}
              placeholder={clinicNameInput.placeholder}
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
