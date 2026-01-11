import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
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
import type { UseAddDentistDialogHook } from '@/hooks/pages/_app/dentists/add-dentist-dialog';

interface AddDentistDialogProps {
  addDentistDialog: UseAddDentistDialogHook;
}

export function AddDentistDialog(props: AddDentistDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogWrapper
      open={props.addDentistDialog.isOpen}
      onOpenChange={props.addDentistDialog.closeDialog}
      title={t('dentists.addDentistDialog.title')}
      description={t('dentists.addDentistDialog.description')}
      icon={EnvelopeSimpleIcon}
      isLoading={props.addDentistDialog.isSubmitting}
      hideFooter
      onEnterSubmit={props.addDentistDialog.onSubmit}
      isEnterDisabled={() => props.addDentistDialog.isSubmitting}
    >
      <Form
        form={props.addDentistDialog.form}
        onSubmit={props.addDentistDialog.onSubmit}
        className="space-y-0"
      >
        <div className="grid gap-5 px-6 text-center">
          <FormField
            control={props.addDentistDialog.form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('dentists.addDentistDialog.emailLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoFocus
                    placeholder={t(
                      'dentists.addDentistDialog.emailPlaceholder'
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
          <LimitedButton
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={props.addDentistDialog.isSubmitting || props.addDentistDialog.isLimitReached}
            disabledReason={props.addDentistDialog.isLimitReached ? props.addDentistDialog.dentistLimit.message : null}
            loading={props.addDentistDialog.isSubmitting}
            loadingProps={{ color: 'white' }}
          >
            {t('dentists.addDentistDialog.inviteButton')}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
