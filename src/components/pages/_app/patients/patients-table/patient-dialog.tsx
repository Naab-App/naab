import { useMemo, useRef, useState } from 'react';

import {
  CheckIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  UsersIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  DialogWrapper,
  Form,
  GenderSelect,
  PhoneInput
} from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useBreakpoint } from '@/hooks/common';
import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';
import { cn } from '@/utils/common';

interface PatientDialogProps {
  patientDialog: UsePatientDialogHook;
}

export function PatientDialog(props: PatientDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const dialog = props.patientDialog;

  const title = dialog.isEditMode
    ? t('patients.patientDialog.editTitle')
    : t('patients.patientDialog.title');

  const icon = dialog.isEditMode ? PencilSimpleIcon : UsersIcon;

  const saveLabel = dialog.isEditMode
    ? t('patients.patientDialog.saveChangesButton')
    : t('patients.patientDialog.saveButton');

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.closeDialog}
      title={title}
      icon={icon}
      isLoading={dialog.isSubmitting}
      hideFooter
      onEnterSubmit={() => dialog.form.handleSubmit()}
      isEnterDisabled={() => dialog.isSubmitting}
    >
      <Form form={dialog.form} className="flex flex-col gap-y-6">
        <div className="grid gap-5 px-6">
          <dialog.form.Field name="name">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('patients.patientDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('patients.patientDialog.namePlaceholder')}
                    disabled={dialog.isSubmitting}
                    value={field.state.value as string}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
          <dialog.form.Field name="gender">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>{t('patients.patientDialog.genderLabel')}</FormLabel>
                <FormControl>
                  <GenderSelect
                    value={
                      field.state.value as 'male' | 'female' | null | undefined
                    }
                    onChange={(value) => field.handleChange(value)}
                    disabled={dialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
          <dialog.form.Field name="phone">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>{t('patients.patientDialog.phoneLabel')}</FormLabel>
                <FormControl>
                  <PhoneInput
                    placeholder={t('patients.patientDialog.phonePlaceholder')}
                    disabled={dialog.isSubmitting}
                    value={field.state.value as string}
                    onChange={(value: string) => field.handleChange(value)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
          <dialog.form.Field name="age">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>{t('patients.patientDialog.ageLabel')}</FormLabel>
                <FormControl>
                  <Input
                    className="w-full"
                    type="number"
                    max={150}
                    placeholder={t('patients.patientDialog.agePlaceholder')}
                    disabled={dialog.isSubmitting}
                    value={(field.state.value as number | null) ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      field.handleChange(val === '' ? null : Number(val));
                    }}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
          <div>
            <Label className="mb-2 block">
              {t('patientAllergies.sectionTitle')}
            </Label>
            <PatientAllergySelector
              allergies={dialog.allergies}
              disabled={dialog.isSubmitting}
            />
          </div>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={dialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          {dialog.isEditMode ? (
            <Button
              type="submit"
              variant="primary"
              className="min-w-18 flex-1"
              disabled={dialog.isSubmitting}
            >
              {saveLabel}
            </Button>
          ) : (
            <LimitedButton
              type="submit"
              variant="primary"
              className="min-w-18 flex-1"
              disabled={dialog.isSubmitting || dialog.isLimitReached}
              disabledReason={
                dialog.isLimitReached ? dialog.patientLimit.message : null
              }
            >
              {saveLabel}
            </LimitedButton>
          )}
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}

interface PatientAllergySelectorProps {
  allergies: UsePatientDialogHook['allergies'];
  disabled?: boolean;
}

function PatientAllergySelector(props: PatientAllergySelectorProps) {
  const { t } = useTranslation();
  const { all, selectedIds, setSelectedIds } = props.allergies;
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedAllergies = useMemo(
    () => all.filter((a) => selectedIds.includes(a.id)),
    [all, selectedIds]
  );

  const filteredAllergies = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return all;
    return all.filter((a) => a.name.toLowerCase().includes(query));
  }, [all, search]);

  const toggleAllergy = (allergyId: string) => {
    setSelectedIds((prev: string[]) =>
      prev.includes(allergyId)
        ? prev.filter((id: string) => id !== allergyId)
        : [...prev, allergyId]
    );
    setSearch('');
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const removeAllergy = (allergyId: string) => {
    setSelectedIds((prev: string[]) =>
      prev.filter((id: string) => id !== allergyId)
    );
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setSearch('');
      inputRef.current?.blur();
    }
    if (
      e.key === 'Backspace' &&
      search === '' &&
      selectedAllergies.length > 0
    ) {
      const last = selectedAllergies[selectedAllergies.length - 1];
      if (last) removeAllergy(last.id);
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
          onClick={(e) => {
            e.preventDefault();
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
                onClick={(e) => {
                  e.stopPropagation();
                  removeAllergy(allergy.id);
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <XIcon className="size-3" />
              </button>
            </Badge>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        onFocusOutside={(e) => e.preventDefault()}
      >
        <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5 sm:hidden">
          <MagnifyingGlassIcon
            className="size-4 shrink-0 text-text-tertiary"
            weight="regular"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
