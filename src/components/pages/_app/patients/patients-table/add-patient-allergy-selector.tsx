import { XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { UseAddPatientDialogHook } from '@/hooks/pages/_app/patients/add-patient-dialog';
import { cn } from '@/utils/common/cn';

interface AddPatientAllergySelectorProps {
  allergies: UseAddPatientDialogHook['allergies'];
  disabled?: boolean;
}

export function AddPatientAllergySelector(
  props: AddPatientAllergySelectorProps
) {
  const { t } = useTranslation();
  const { danger, normal, selectedIds, setSelectedIds } = props.allergies;

  const toggleAllergy = (allergyId: string) => {
    setSelectedIds((previous: string[]) =>
      previous.includes(allergyId)
        ? previous.filter((id: string) => id !== allergyId)
        : [...previous, allergyId]
    );
  };

  const selectedAllergies = [...danger, ...normal].filter((allergy) =>
    selectedIds.includes(allergy.id)
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {selectedAllergies.map((allergy) => (
          <Badge
            key={allergy.id}
            variant={
              allergy.dangerLevel === 'danger' ? 'destructive' : 'secondary'
            }
            className="gap-1 pe-1"
          >
            {allergy.name}
            <button
              type="button"
              className="rounded-full p-0.5 hover:bg-black/10"
              onClick={() => toggleAllergy(allergy.id)}
              disabled={props.disabled}
            >
              <XIcon className="size-3" />
            </button>
          </Badge>
        ))}
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-start text-text-secondary"
            disabled={props.disabled}
          >
            {t('patientAllergies.comboboxPlaceholder')}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="flex max-h-(--radix-popover-content-available-height) w-72 flex-col overflow-hidden p-0"
          align="start"
        >
          <div
            onWheel={(event) => event.stopPropagation()}
            className="max-h-60 min-h-0 flex-1 overflow-y-auto p-1"
          >
            {danger.length > 0 && (
              <div className="mb-1">
                <p className="px-2 py-1.5 text-xs font-semibold text-error uppercase tracking-wide">
                  {t('patientAllergies.dangerGroup')}
                </p>
                {danger.map((allergy) => (
                  <label
                    key={allergy.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                      selectedIds.includes(allergy.id) && 'bg-accent/50'
                    )}
                  >
                    <Checkbox
                      checked={selectedIds.includes(allergy.id)}
                      onCheckedChange={() => toggleAllergy(allergy.id)}
                    />
                    <span className="text-text-primary">{allergy.name}</span>
                  </label>
                ))}
              </div>
            )}
            {normal.length > 0 && (
              <div>
                <p className="px-2 py-1.5 text-xs font-semibold text-text-secondary uppercase tracking-wide">
                  {t('patientAllergies.normalGroup')}
                </p>
                {normal.map((allergy) => (
                  <label
                    key={allergy.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                      selectedIds.includes(allergy.id) && 'bg-accent/50'
                    )}
                  >
                    <Checkbox
                      checked={selectedIds.includes(allergy.id)}
                      onCheckedChange={() => toggleAllergy(allergy.id)}
                    />
                    <span className="text-text-primary">{allergy.name}</span>
                  </label>
                ))}
              </div>
            )}
            {danger.length === 0 && normal.length === 0 && (
              <p className="px-2 py-4 text-sm text-text-secondary text-center">
                {t('patientAllergies.comboboxEmpty')}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
