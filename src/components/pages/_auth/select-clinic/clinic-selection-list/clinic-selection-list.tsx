import { ClinicSelectionCard } from './clinic-selection-card';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import type { SelectClinicHook } from '@/hooks/pages/_auth';

interface ClinicSelectionListProps {
  selectClinic: SelectClinicHook;
}

export function ClinicSelectionList(props: ClinicSelectionListProps) {
  return (
    <FormField
      control={props.selectClinic.form.control}
      name="clinicId"
      render={({ field }) => (
        <FormItem>
          <FormControl>
            <div className="flex flex-col gap-y-3">
              {props.selectClinic.clinics.map((clinic) => (
                <ClinicSelectionCard
                  key={clinic.id}
                  isSelected={field.value === clinic.id}
                  name={clinic.name}
                  address={clinic.address}
                  onClick={() => field.onChange(clinic.id)}
                />
              ))}
            </div>
          </FormControl>
        </FormItem>
      )}
    />
  );
}
