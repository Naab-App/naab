import { PencilSimpleIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AgePicker } from '@/components/common';
import { DentitionTypeSelect } from '@/components/common/dentition-type-select/dentition-type-select';
import { Form } from '@/components/common/form-wrapper';
import { GenderSelect } from '@/components/common/gender-select/gender-select';
import { LimitedButton } from '@/components/common/limited-button';
import { PhoneInput } from '@/components/common/phone-input';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { PatientAllergySelector } from '@/components/pages/_app/patients/patients-table/patient-allergy-selector';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface PatientDialogProps {
  patientDialog: UsePatientDialogHook;
}

export function PatientDialog(props: PatientDialogProps) {
  const { t } = useTranslation();
  const shouldAutoFocus = canAutoFocus();
  const dialog = props.patientDialog;

  const title = dialog.isEditMode
    ? t('patients.patientDialog.editTitle')
    : t('patients.patientDialog.title');

  const icon = dialog.isEditMode ? PencilSimpleIcon : UsersIcon;

  const saveLabel = dialog.isEditMode
    ? t('common.saveChanges')
    : t('common.create');

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          dialog.closeDialog();
        }
      }}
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
                <FormLabel>{t('patients.patientDialog.genderLabel')}</FormLabel>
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
            name="dentitionType"
            render={({ field }) => (
              <FormItem className={dialog.isEditMode ? 'hidden' : undefined}>
                <FormLabel>
                  {t('patients.patientDialog.dentitionTypeLabel')}
                </FormLabel>
                <FormControl>
                  <DentitionTypeSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={dialog.isSubmitting}
                    translationPrefix="patients.patientDialog"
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
                <FormLabel>{t('patients.patientDialog.phoneLabel')}</FormLabel>
                <FormControl>
                  <PhoneInput
                    normalizeIlPsOnBlur
                    placeholder={t('patients.patientDialog.phonePlaceholder')}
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
            name="dateOfBirth"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.patientDialog.dateOfBirthLabel')}
                </FormLabel>
                <FormControl>
                  <AgePicker
                    value={field.value ?? null}
                    onChange={field.onChange}
                    placeholder={t(
                      'patients.patientDialog.dateOfBirthPlaceholder'
                    )}
                    error={fieldState.invalid}
                    disabled={dialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
        <DialogFooter>
          <DialogCancelButton layout="grow" disabled={dialog.isSubmitting}>
            {t('common.cancel')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            layout="grow"
            disabled={
              dialog.isSubmitting ||
              (!dialog.isEditMode && dialog.isLimitReached)
            }
            disabledReason={
              !dialog.isEditMode && dialog.isLimitReached
                ? dialog.patientLimit.message
                : null
            }
          >
            {saveLabel}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
