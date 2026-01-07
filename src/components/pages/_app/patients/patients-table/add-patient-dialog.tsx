import { UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  DatePicker,
  DialogWrapper,
  Form,
  GenderSelect,
  PhoneInput
} from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { UseAddPatientDialogHook } from '@/hooks/pages/_app/patients/add-patient-dialog';

interface AddPatientDialogProps {
  addPatientDialog: UseAddPatientDialogHook;
}

export function AddPatientDialog(props: AddPatientDialogProps) {
  const { t } = useTranslation();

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
        className="space-y-0"
      >
        <div className="grid gap-5 px-6 text-center">
          <FormField
            control={props.addPatientDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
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
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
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
            name="dateOfBirth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.dateOfBirthLabel')}
                </FormLabel>
                <FormControl>
                  <DatePicker
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t(
                      'patients.addPatientDialog.dateOfBirthPlaceholder'
                    )}
                    disabled={props.addPatientDialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1"
              disabled={props.addPatientDialog.isSubmitting}
            >
              {t('patients.addPatientDialog.cancelButton')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={props.addPatientDialog.isSubmitting}
          >
            {t('patients.addPatientDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
