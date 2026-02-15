import { WarningDiamondIcon, WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CardSelect } from '@/components/common/card-select/card-select';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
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
                  {t('allergies.addAllergyDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t(
                      'allergies.addAllergyDialog.namePlaceholder'
                    )}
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
            name="dangerLevel"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('allergies.addAllergyDialog.dangerLevelLabel')}
                </FormLabel>
                <FormControl>
                  <CardSelect
                    options={localizedDangerLevelOptions}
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
            name="description"
            render={({ field }) => (
              <FormItem>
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
                    {...field}
                    value={field.value ?? ''}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={dialog.isSubmitting}
          >
            {t('allergies.addAllergyDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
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
