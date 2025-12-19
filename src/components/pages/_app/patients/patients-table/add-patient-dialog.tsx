import { UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { PhoneInput } from '@/components/common';
import { Form } from '@/components/common/form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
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
    <Dialog
      open={props.addPatientDialog.isOpen}
      onOpenChange={props.addPatientDialog.closeDialog}
    >
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden">
        <Form
          form={props.addPatientDialog.form}
          onSubmit={props.addPatientDialog.onSubmit}
          className="space-y-0"
        >
          <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-4 pb-3 bg-background-surface border-b border-border-subtle">
            <div className="rounded-xl bg-background-base p-2 border">
              <UsersIcon size={24} weight="duotone" />
            </div>
            <DialogTitle>{t('patients.addPatientDialog.title')}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-5 px-6 py-6">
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
                      placeholder={t(
                        'patients.addPatientDialog.namePlaceholder'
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
          </div>
          <DialogFooter className="px-6 py-5">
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
              loading={props.addPatientDialog.isSubmitting}
            >
              {t('patients.addPatientDialog.saveButton')}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
