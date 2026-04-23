import { CheckIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TagCombobox } from '@/components/common/tag-combobox';
import { TruncateText } from '@/components/common/truncate-text';
import { badgeVariants } from '@/components/ui/badge';
import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';
import { cn } from '@/utils/common/cn';

interface PatientAllergySelectorProps {
  allergies: UsePatientDialogHook['allergies'];
  disabled?: boolean;
}

export function PatientAllergySelector(props: PatientAllergySelectorProps) {
  const { t } = useTranslation();

  return (
    <TagCombobox
      items={props.allergies.all}
      selectedIds={props.allergies.selectedIds}
      onSelectedIdsChange={props.allergies.setSelectedIds}
      getItemId={(item) => item.id}
      placeholder={t('patientAllergies.comboboxPlaceholder')}
      emptyLabel={t('patientAllergies.comboboxEmpty')}
      noMatchLabel={t('patientAllergies.comboboxNoSearchMatch')}
      disabled={props.disabled}
      renderTag={(allergy, ctx) => (
        <button
          type="button"
          disabled={props.disabled}
          aria-label={t('patientAllergies.removeTagAria', {
            name: allergy.name
          })}
          className={cn(
            badgeVariants({
              variant:
                allergy.dangerLevel === 'danger' ? 'destructive' : 'secondary'
            }),
            'max-w-full min-w-0 shrink cursor-pointer gap-1',
            'transition-colors duration-150',
            allergy.dangerLevel === 'danger'
              ? 'hover:bg-[color-mix(in_oklab,var(--error-bg),black_8%)] active:bg-[color-mix(in_oklab,var(--error-bg),black_14%)]'
              : 'hover:bg-secondary-active active:bg-[color-mix(in_oklab,var(--secondary-active),black_5%)]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-1',
            props.disabled && 'pointer-events-none opacity-50'
          )}
          onClick={(event) => {
            event.stopPropagation();
            ctx.onRemove();
          }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <TruncateText
            as="span"
            className="min-w-0 max-w-[120px] sm:max-w-[180px]"
          >
            {allergy.name}
          </TruncateText>
          <XIcon className="size-3 shrink-0 opacity-90" aria-hidden />
        </button>
      )}
      renderOption={(allergy, ctx) => (
        <button
          type="button"
          onClick={ctx.onSelect}
          className={cn(
            'flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-sm bg-transparent px-2 py-2.5 text-sm outline-hidden select-none transition-[color] duration-200 overflow-hidden',
            'text-text-secondary [&_span]:text-inherit',
            ctx.selected && 'text-text-primary',
            ctx.isUnderSlab && 'text-secondary-foreground',
            ctx.selected && ctx.isUnderSlab && 'text-secondary-foreground'
          )}
        >
          <span
            className={cn(
              'size-2.5 rounded-full shrink-0',
              allergy.dangerLevel === 'danger' ? 'bg-error' : 'bg-primary'
            )}
          />
          <TruncateText as="span" className="min-w-0 flex-1 text-start">
            {allergy.name}
          </TruncateText>
          {ctx.selected && (
            <CheckIcon
              className="size-4 shrink-0 ms-auto text-current"
              weight="bold"
            />
          )}
        </button>
      )}
    />
  );
}
