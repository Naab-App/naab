import { UsersIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  DialogWrapper,
  Form,
  GenderSelect,
  PhoneInput,
  SimpleDatePicker
} from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { UseAddPatientDialogHook } from '@/hooks/pages/_app/patients/add-patient-dialog';
import { cn } from '@/utils/common';

interface AddPatientDialogProps {
  addPatientDialog: UseAddPatientDialogHook;
}

export function AddPatientDialog(props: AddPatientDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;

  return (
    <DialogWrapper
      open={props.addPatientDialog.isOpen}
      onOpenChange={props.addPatientDialog.closeDialog}
      title={t('patients.addPatientDialog.title')}
      icon={UsersIcon}
      isLoading={props.addPatientDialog.isSubmitting}
      hideFooter
      onEnterSubmit={() => props.addPatientDialog.form.handleSubmit()}
      isEnterDisabled={() => props.addPatientDialog.isSubmitting}
    >
      <Form
        form={props.addPatientDialog.form}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6 text-center">
          <props.addPatientDialog.form.Field name="name">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('patients.addPatientDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('patients.addPatientDialog.namePlaceholder')}
                    disabled={props.addPatientDialog.isSubmitting}
                    value={field.state.value as string}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.addPatientDialog.form.Field>
          <props.addPatientDialog.form.Field name="age">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>
                  {t('patients.addPatientDialog.ageLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    max={150}
                    placeholder={t('patients.addPatientDialog.agePlaceholder')}
                    disabled={props.addPatientDialog.isSubmitting}
                    value={field.state.value ?? ''}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.addPatientDialog.form.Field>
          <props.addPatientDialog.form.Field name="gender">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>
                  {t('patients.addPatientDialog.genderLabel')}
                </FormLabel>
                <FormControl>
                  <GenderSelect
                    value={field.state.value}
                    onChange={field.handleChange}
                    disabled={props.addPatientDialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.addPatientDialog.form.Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <props.addPatientDialog.form.Field name="phone">
              {(field) => (
                <FormItem errors={field.state.meta.errors}>
                  <FormLabel required>
                    {t('patients.addPatientDialog.phoneLabel')}
                  </FormLabel>
                  <FormControl>
                    <PhoneInput
                      placeholder={t(
                        'patients.addPatientDialog.phonePlaceholder'
                      )}
                      disabled={props.addPatientDialog.isSubmitting}
                      value={field.state.value as string}
                      onChange={(value: string) => field.handleChange(value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            </props.addPatientDialog.form.Field>
            <props.addPatientDialog.form.Field name="dateOfBirth">
              {(field) => (
                <FormItem errors={field.state.meta.errors}>
                  <FormLabel>
                    {t('patients.addPatientDialog.dateOfBirthLabel')}
                  </FormLabel>
                  <FormControl>
                    <SimpleDatePicker
                      label={t(
                        'patients.addPatientDialog.dateOfBirthPlaceholder'
                      )}
                      value={
                        (field.state.value as Date | null | undefined) ?? null
                      }
                      onChange={(date: Date | null) => field.handleChange(date)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            </props.addPatientDialog.form.Field>
          </div>
          <div>
            <Label className="mb-2 block">
              {t('patientAllergies.sectionTitle')}
            </Label>
            <AddPatientAllergySelector
              allergies={props.addPatientDialog.allergies}
              disabled={props.addPatientDialog.isSubmitting}
            />
          </div>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={props.addPatientDialog.isSubmitting}
          >
            {t('patients.addPatientDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={
              props.addPatientDialog.isSubmitting ||
              props.addPatientDialog.isLimitReached
            }
            disabledReason={
              props.addPatientDialog.isLimitReached
                ? props.addPatientDialog.patientLimit.message
                : null
            }
          >
            {t('patients.addPatientDialog.saveButton')}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}

interface AddPatientAllergySelectorProps {
  allergies: UseAddPatientDialogHook['allergies'];
  disabled?: boolean;
}

function AddPatientAllergySelector(props: AddPatientAllergySelectorProps) {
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
        <PopoverContent className="w-72 p-0" align="start">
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
        </PopoverContent>
      </Popover>
    </div>
  );
}
