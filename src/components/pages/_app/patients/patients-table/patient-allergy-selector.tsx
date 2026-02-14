import { useMemo, useRef, useState } from 'react';
import { CheckIcon, MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';
import { cn } from '@/utils/common/cn';

interface PatientAllergySelectorProps {
  allergies: UsePatientDialogHook['allergies'];
  disabled?: boolean;
}

export function PatientAllergySelector(props: PatientAllergySelectorProps) {
  const { t } = useTranslation();
  const { all, selectedIds, setSelectedIds } = props.allergies;
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedAllergies = useMemo(
    () => all.filter((allergy) => selectedIds.includes(allergy.id)),
    [all, selectedIds]
  );

  const filteredAllergies = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return all;

    return all.filter((allergy) => allergy.name.toLowerCase().includes(query));
  }, [all, search]);

  const toggleAllergy = (allergyId: string) => {
    setSelectedIds((previous: string[]) =>
      previous.includes(allergyId)
        ? previous.filter((id: string) => id !== allergyId)
        : [...previous, allergyId]
    );
    setSearch('');
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const removeAllergy = (allergyId: string) => {
    setSelectedIds((previous: string[]) =>
      previous.filter((id: string) => id !== allergyId)
    );
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      setSearch('');
      inputRef.current?.blur();
    }
    if (
      event.key === 'Backspace' &&
      search === '' &&
      selectedAllergies.length > 0
    ) {
      const lastSelected = selectedAllergies[selectedAllergies.length - 1];
      if (lastSelected) removeAllergy(lastSelected.id);
    }
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <div
          ref={containerRef}
          role="combobox"
          aria-expanded={isOpen}
          className={cn(
            'flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-border-default bg-background-base px-2.5 py-1.5 text-start text-sm transition-all duration-200 hover:border-border-dark focus-within:border-border-dark focus-within:ring-0.4',
            props.disabled && 'pointer-events-none opacity-50'
          )}
          onClick={(event) => {
            event.preventDefault();
            if (!isOpen) setIsOpen(true);
            inputRef.current?.focus();
          }}
        >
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
                onClick={(event) => {
                  event.stopPropagation();
                  removeAllergy(allergy.id);
                }}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedAllergies.length > 0
                ? ''
                : t('patientAllergies.comboboxPlaceholder')
            }
            disabled={props.disabled}
            className="min-w-20 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
          />
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) sm:w-(--radix-popover-trigger-width) max-w-none p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
      >
        <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5 sm:hidden">
          <MagnifyingGlassIcon
            className="size-4 shrink-0 text-text-tertiary"
            weight="regular"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('patientAllergies.comboboxPlaceholder')}
            className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
            autoFocus
          />
        </div>
        <div className="max-h-48 overflow-y-auto overscroll-contain p-1">
          {filteredAllergies.length === 0 ? (
            <p className="py-4 text-center text-sm text-text-secondary">
              {t('patientAllergies.comboboxEmpty')}
            </p>
          ) : (
            filteredAllergies.map((allergy) => {
              const isSelected = selectedIds.includes(allergy.id);

              return (
                <button
                  key={allergy.id}
                  type="button"
                  onClick={() => toggleAllergy(allergy.id)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-text-primary transition-colors hover:bg-secondary/40"
                >
                  <span
                    className={cn(
                      'size-2.5 rounded-full shrink-0',
                      allergy.dangerLevel === 'danger'
                        ? 'bg-error'
                        : 'bg-border-default'
                    )}
                  />
                  <span className="flex-1 text-start">{allergy.name}</span>
                  {isSelected && (
                    <CheckIcon
                      className="size-4 shrink-0 text-primary"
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
