import { FloppyDiskIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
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
import { useSaveFilterDialog } from '@/hooks/common/save-filter-dialog';

interface SaveFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName?: string;
  isLoading?: boolean;
  onSave: (name: string) => void;
}

export function SaveFilterDialog(props: SaveFilterDialogProps) {
  const { t } = useTranslation();
  const saveFilterDialog = useSaveFilterDialog(props);

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={saveFilterDialog.handleOpenChange}
      title={
        props.initialName
          ? t('common.advancedFilter.saveDialog.editTitle')
          : t('common.advancedFilter.saveDialog.title')
      }
      icon={FloppyDiskIcon}
      isLoading={props.isLoading}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.save')}
      confirmType="submit"
      confirmDisabled={saveFilterDialog.confirmDisabled}
    >
      <DialogWrapperForm
        form={saveFilterDialog.form}
        onSubmit={saveFilterDialog.onSubmit}
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={saveFilterDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('common.advancedFilter.saveDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'common.advancedFilter.saveDialog.namePlaceholder'
                    )}
                    disabled={props.isLoading}
                    {...field}
                    ref={(element) => {
                      field.ref(element);
                      saveFilterDialog.nameInputRef.current = element;
                    }}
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
