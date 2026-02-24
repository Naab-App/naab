import { UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DentitionTypeSelect } from '@/components/common/dentition-type-select/dentition-type-select';
import { Form } from '@/components/common/form-wrapper';
import { GenderSelect } from '@/components/common/gender-select/gender-select';
import { LimitedButton } from '@/components/common/limited-button';
import { PhoneInput } from '@/components/common/phone-input';
import { SimpleDatePicker } from '@/components/common/simple-date-picker/simple-date-picker';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { AddPatientAllergySelector } from '@/components/pages/_app/patients/patients-table/add-patient-allergy-selector';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { UseAddPatientDialogHook } from '@/hooks/pages/_app/patients/add-patient-dialog';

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
      onEnterSubmit={props.addPatientDialog.onSubmit}
      isEnterDisabled={() => props.addPatientDialog.isSubmitting}
    >
      <Form
        form={props.addPatientDialog.form}
        onSubmit={props.addPatientDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6 text-center">
          <FormField
            control={props.addPatientDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('patients.addPatientDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('patients.addPatientDialog.namePlaceholder')}
                    disabled={props.addPatientDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.addPatientDialog.form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.genderLabel')}
                </FormLabel>
                <FormControl>
                  <GenderSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={props.addPatientDialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.addPatientDialog.form.control}
            name="dentitionType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.dentitionTypeLabel')}
                </FormLabel>
                <FormControl>
                  <DentitionTypeSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={props.addPatientDialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField
              control={props.addPatientDialog.form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>
                    {t('patients.addPatientDialog.phoneLabel')}
                  </FormLabel>
                  <FormControl>
                    <PhoneInput
                      placeholder={t(
                        'patients.addPatientDialog.phonePlaceholder'
                      )}
                      disabled={props.addPatientDialog.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.addPatientDialog.form.control}
              name="dateOfBirth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('patients.addPatientDialog.dateOfBirthLabel')}
                  </FormLabel>
                  <FormControl>
                    <SimpleDatePicker
                      label={t(
                        'patients.addPatientDialog.dateOfBirthPlaceholder'
                      )}
                      value={field.value ?? null}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            layout="dialogAction"
            disabled={props.addPatientDialog.isSubmitting}
          >
            {t('patients.addPatientDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            layout="dialogAction"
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
