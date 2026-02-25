import { PencilSimpleIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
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
import { Button } from '@/components/ui/button';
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
    ? t('patients.patientDialog.saveChangesButton')
    : t('patients.patientDialog.saveButton');

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.closeDialog}
      title={title}
      icon={icon}
      hideFooter
      onEnterSubmit={dialog.onSubmit}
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
                  <GenderSelect value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={dialog.form.control}
            name="dentitionType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.patientDialog.dentitionTypeLabel')}
                </FormLabel>
                <FormControl>
                  <DentitionTypeSelect
                    value={field.value}
                    onChange={field.onChange}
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
                    placeholder={t('patients.patientDialog.phonePlaceholder')}
                    {...field}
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
            <PatientAllergySelector allergies={dialog.allergies} />
          </div>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton layout="dialogAction">
            {t('common.cancel')}
          </DialogCancelButton>
          {dialog.isEditMode ? (
            <Button type="submit" variant="primary" layout="dialogAction">
              {saveLabel}
            </Button>
          ) : (
            <LimitedButton
              type="submit"
              variant="primary"
              layout="dialogAction"
              disabled={dialog.isLimitReached}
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
