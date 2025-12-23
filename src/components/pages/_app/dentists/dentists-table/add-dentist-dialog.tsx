import { UserIcon } from '@phosphor-icons/react';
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
import type { UseAddDentistDialogHook } from '@/hooks/pages/_app/dentists/add-dentist-dialog';

interface AddDentistDialogProps {
  addDentistDialog: UseAddDentistDialogHook;
}

export function AddDentistDialog(props: AddDentistDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog
      open={props.addDentistDialog.isOpen}
      onOpenChange={props.addDentistDialog.closeDialog}
    >
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-center gap-2 px-6 pt-4 pb-3 bg-background-surface border-b border-border-subtle text-center sm:text-center">
          <div className="rounded-xl bg-background-base p-2 border">
            <UserIcon size={24} weight="duotone" />
          </div>
          <DialogTitle className="text-center">
            {t('dentists.addDentistDialog.title')}
          </DialogTitle>
        </DialogHeader>
        <Form
          form={props.addDentistDialog.form}
          onSubmit={props.addDentistDialog.onSubmit}
          className="space-y-0"
        >
          <div className="grid gap-5 px-6 py-6 text-center">
            <FormField
              control={props.addDentistDialog.form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="text-center">
                  <FormLabel>
                    {t('dentists.addDentistDialog.nameLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      autoFocus
                      placeholder={t(
                        'dentists.addDentistDialog.namePlaceholder'
                      )}
                      disabled={props.addDentistDialog.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.addDentistDialog.form.control}
              name="phone"
              render={({ field }) => (
                <FormItem className="text-center">
                  <FormLabel>
                    {t('dentists.addDentistDialog.phoneLabel')}
                  </FormLabel>
                  <FormControl>
                    <PhoneInput
                      placeholder={t(
                        'dentists.addDentistDialog.phonePlaceholder'
                      )}
                      disabled={props.addDentistDialog.isSubmitting}
                      {...field}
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
                disabled={props.addDentistDialog.isSubmitting}
              >
                {t('dentists.addDentistDialog.cancelButton')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="primary"
              className="min-w-18 flex-1"
              loading={props.addDentistDialog.isSubmitting}
            >
              {t('dentists.addDentistDialog.saveButton')}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
