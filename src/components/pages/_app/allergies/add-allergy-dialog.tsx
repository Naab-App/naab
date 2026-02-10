import { WarningDiamondIcon, WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { CardSelect } from '@/components/common/card-select/card-select';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

interface AddAllergyDialogProps {
  allergyDialog: AllergiesHook['allergyDialog'];
}

const dangerLevelOptions = [
  {
    value: 'danger' as const,
    label: '',
    icon: WarningIcon,
    variant: 'danger' as const
  },
  {
    value: 'normal' as const,
    label: '',
    icon: WarningDiamondIcon
  }
];

export function AddAllergyDialog(props: AddAllergyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.allergyDialog;

  const title = dialog.isEditMode
    ? t('allergies.editAllergyDialog.title')
    : t('allergies.addAllergyDialog.title');

  const localizedDangerLevelOptions = dangerLevelOptions.map((opt) => ({
    ...opt,
    label: t(`allergies.dangerLevel.${opt.value}`)
  }));

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.closeDialog}
      title={title}
      icon={WarningDiamondIcon}
      isLoading={dialog.isSubmitting}
      hideFooter
    >
      <Form form={dialog.form} className="flex flex-col gap-y-6">
        <div className="grid gap-5 px-6">
          <dialog.form.Field name="name">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('allergies.addAllergyDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t(
                      'allergies.addAllergyDialog.namePlaceholder'
                    )}
                    disabled={dialog.isSubmitting}
                    value={field.state.value as string}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
          <dialog.form.Field name="dangerLevel">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('allergies.addAllergyDialog.dangerLevelLabel')}
                </FormLabel>
                <FormControl>
                  <CardSelect
                    options={localizedDangerLevelOptions}
                    value={field.state.value as string}
                    onChange={(value) =>
                      field.handleChange(value as 'danger' | 'normal')
                    }
                    disabled={dialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
          <dialog.form.Field name="description">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>
                  {t('allergies.addAllergyDialog.descriptionLabel')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t(
                      'allergies.addAllergyDialog.descriptionPlaceholder'
                    )}
                    disabled={dialog.isSubmitting}
                    rows={3}
                    value={(field.state.value as string | null) ?? ''}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={dialog.isSubmitting}
          >
            {t('allergies.addAllergyDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={dialog.isSubmitting}
          >
            {dialog.isEditMode
              ? t('allergies.editAllergyDialog.saveButton')
              : t('allergies.addAllergyDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
