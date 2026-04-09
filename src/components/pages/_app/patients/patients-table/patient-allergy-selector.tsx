import { CheckIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { usePatientAllergySelector } from '@/hooks/pages/_app/patients/patient-allergy-selector';
import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

interface PatientAllergySelectorProps {
  allergies: UsePatientDialogHook['allergies'];
  disabled?: boolean;
}

export function PatientAllergySelector(props: PatientAllergySelectorProps) {
  const { t } = useTranslation();
  const patientAllergySelector = usePatientAllergySelector({
    allergies: props.allergies
  });

  return (
    <Popover
      open={patientAllergySelector.isOpen}
      onOpenChange={patientAllergySelector.handleOpenChange}
    >
      <PopoverTrigger asChild>
        <div
          ref={patientAllergySelector.containerRef}
          role="combobox"
          aria-expanded={patientAllergySelector.isOpen}
          className={cn(
            'flex min-h-10 min-w-0 w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-border-default bg-background-base px-2.5 py-1.5 text-start text-sm transition-all duration-200 hover:border-border-dark focus-within:border-border-dark focus-within:ring-0.4 overflow-hidden',
            props.disabled && 'pointer-events-none opacity-50'
          )}
          onClick={patientAllergySelector.handleContainerClick}
        >
          {patientAllergySelector.selectedAllergies.map((allergy) => (
            <Badge
              key={allergy.id}
              variant={
                allergy.dangerLevel === 'danger' ? 'destructive' : 'secondary'
              }
              className="max-w-full min-w-0 shrink gap-1 pe-1"
            >
              <TruncateText
                as="span"
                className="min-w-0 max-w-[120px] sm:max-w-[180px]"
              >
                {allergy.name}
              </TruncateText>
              <button
                type="button"
                className="rounded-full p-0.5 hover:bg-black/10"
                onClick={(event) => {
                  event.stopPropagation();
                  patientAllergySelector.removeAllergy(allergy.id);
                }}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
          <input
            ref={patientAllergySelector.inputRef}
            type="text"
            value={patientAllergySelector.search}
            onChange={(event) =>
              patientAllergySelector.setSearch(event.target.value)
            }
            onFocus={patientAllergySelector.focusInput}
            onKeyDown={patientAllergySelector.handleKeyDown}
            placeholder={
              patientAllergySelector.selectedAllergies.length > 0
                ? ''
                : t('patientAllergies.comboboxPlaceholder')
            }
            disabled={props.disabled}
            className="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
          />
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) sm:w-(--radix-popover-trigger-width) max-w-none flex-col overflow-hidden p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-border-default px-3 py-2.5 sm:hidden">
          <MagnifyingGlassIcon
            className="size-4 shrink-0 text-text-tertiary"
            weight="regular"
          />
          <input
            type="text"
            value={patientAllergySelector.search}
            onChange={(event) =>
              patientAllergySelector.setSearch(event.target.value)
            }
            placeholder={t('patientAllergies.comboboxPlaceholder')}
            className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
            autoFocus={canAutoFocus()}
          />
        </div>
        <div
          onWheel={(event) => event.stopPropagation()}
          className="max-h-56 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-1"
        >
          {patientAllergySelector.filteredAllergies.length === 0 ? (
            <p className="py-4 text-center text-sm text-text-secondary">
              {props.allergies.all.length === 0
                ? t('patientAllergies.comboboxEmpty')
                : t('patientAllergies.comboboxNoSearchMatch')}
            </p>
          ) : (
            patientAllergySelector.filteredAllergies.map((allergy) => {
              const isSelected = patientAllergySelector.selectedIds.includes(
                allergy.id
              );

              return (
                <button
                  key={allergy.id}
                  type="button"
                  onClick={() =>
                    patientAllergySelector.toggleAllergy(allergy.id)
                  }
                  className="flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2.5 text-sm text-text-primary transition-colors hover:bg-secondary/40 overflow-hidden"
                >
                  <span
                    className={cn(
                      'size-2.5 rounded-full shrink-0',
                      allergy.dangerLevel === 'danger'
                        ? 'bg-error'
                        : 'bg-primary'
                    )}
                  />
                  <TruncateText as="span" className="min-w-0 flex-1 text-start">
                    {allergy.name}
                  </TruncateText>
                  {isSelected && (
                    <CheckIcon
                      className="size-4 shrink-0 text-primary ms-auto"
                      weight="bold"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
