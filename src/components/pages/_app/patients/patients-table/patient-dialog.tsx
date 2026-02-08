import { PencilSimpleIcon, UsersIcon, XIcon } from '@phosphor-icons/react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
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
import { Checkbox } from '@/components/ui/checkbox';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
      onEnterSubmit={dialog.onSubmit}
      isEnterDisabled={() => dialog.isSubmitting}
    >
      <Form
        form={dialog.form}
        onSubmit={dialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={dialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('patients.patientDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('patients.patientDialog.namePlaceholder')}
                    disabled={dialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={dialog.form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.patientDialog.genderLabel')}
                </FormLabel>
                <FormControl>
                  <GenderSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={dialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={dialog.form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.patientDialog.phoneLabel')}
                </FormLabel>
                <FormControl>
                  <PhoneInput
                    placeholder={t('patients.patientDialog.phonePlaceholder')}
                    disabled={dialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {dialog.isEditMode && (
            <div>
              <Label className="mb-2 block">
                {t('patientAllergies.sectionTitle')}
              </Label>
              <PatientAllergySelector
                allergies={dialog.allergies}
                disabled={dialog.isSubmitting}
              />
            </div>
          )}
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
  const { danger, normal, selectedIds, setSelectedIds } = props.allergies;

  const toggleAllergy = (allergyId: string) => {
    setSelectedIds((prev: string[]) =>
      prev.includes(allergyId)
        ? prev.filter((id: string) => id !== allergyId)
        : [...prev, allergyId]
    );
  };

  const selectedAllergies = [...danger, ...normal].filter((a) =>
    selectedIds.includes(a.id)
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {selectedAllergies.map((allergy) => (
          <Badge
            key={allergy.id}
            variant={allergy.dangerLevel === 'danger' ? 'destructive' : 'secondary'}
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
      <PopoverPrimitive.Root>
        <PopoverPrimitive.Trigger asChild>
          <button
            type="button"
            className={cn(
              'flex items-center h-8 px-2.5 text-sm gap-x-1.5 w-full justify-start rounded-lg border border-border-default bg-background-base hover:bg-background-surface text-text-secondary',
              props.disabled && 'opacity-50 pointer-events-none'
            )}
            disabled={props.disabled}
          >
            {t('patientAllergies.comboboxPlaceholder')}
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={4}
            className="bg-background-base text-popover-foreground z-50 w-72 max-w-sm rounded-xl border p-0 shadow-md outline-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2"
          >
            <div className="max-h-60 overflow-y-auto p-1">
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
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}
