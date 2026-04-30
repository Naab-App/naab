import { PencilSimpleIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { PatientDateOfBirthInput } from '@/components/pages/_app/patients/patient-date-of-birth-input';
import { DentitionTypeSelect } from '@/components/common/dentition-type-select/dentition-type-select';
import { LimitedButton } from '@/components/common/limited-button';
import { GenderSelect } from '@/components/common/gender-select/gender-select';
import { PhoneInput } from '@/components/common/phone-input';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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

  const isLimitBlocked = !dialog.isEditMode && dialog.isLimitReached;

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.closeDialog}
      title={title}
      icon={icon}
      isLoading={dialog.isSubmitting}
      cancelLabel={t('common.cancel')}
      confirmType="submit"
      confirmDisabled={
        dialog.isSubmitting ||
        (!dialog.isEditMode && dialog.isLimitReached)
      }
      renderConfirmButton={({ formId, disabled }) => (
        <LimitedButton
          form={formId}
          type="submit"
          variant="primary"
          layout="dialogAction"
          disabled={disabled}
          disabledReason={
            isLimitBlocked ? dialog.patientLimit.message : undefined
          }
        >
          {saveLabel}
        </LimitedButton>
      )}
    >
      <DialogWrapperForm form={dialog.form} onSubmit={dialog.onSubmit}>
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
            render={({ fieldState }) => (
              <FormItem>
                <FormLabel>{t('patients.patientDialog.dateOfBirthLabel')}</FormLabel>
                <FormControl>
                  <PatientDateOfBirthInput
                    patientForm={dialog.form}
                    monthDayPlaceholder={t(
                      'common.agePicker.monthDayPlaceholder'
                    )}
                    yearPlaceholder={t('common.agePicker.yearPlaceholder')}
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
