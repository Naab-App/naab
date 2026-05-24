import { WarningDiamondIcon, WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CardSelect } from '@/components/common/card-select';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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

interface AllergyDialogProps {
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

export function AllergyDialog(props: AllergyDialogProps) {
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
      onOpenChange={(open) => {
        if (!open) {
          dialog.closeDialog();
        }
      }}
      title={title}
      icon={WarningDiamondIcon}
      isLoading={dialog.isSubmitting}
      cancelLabel={t('allergies.addAllergyDialog.cancelButton')}
      confirmLabel={
        dialog.isEditMode ? t('common.saveChanges') : t('common.create')
      }
      confirmType="submit"
      confirmDisabled={dialog.isSubmitting}
    >
      <DialogWrapperForm form={dialog.form} onSubmit={dialog.onSubmit}>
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
                <FormLabel
                  required
                  hint={t('allergies.addAllergyDialog.dangerLevelHint')}
                >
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
