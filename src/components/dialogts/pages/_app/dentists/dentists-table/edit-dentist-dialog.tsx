import { type ComponentProps, useState } from 'react';
import {
  PencilSimpleIcon,
  PercentIcon,
  WarningIcon
} from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { TruncateText } from '@/components/common/truncate-text';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { UseEditDentistDialogHook } from '@/hooks/pages/_app/dentists/edit-dentist-dialog';

interface EditDentistDialogProps {
  editDentistDialog: UseEditDentistDialogHook;
}

type PopoverOutsideInteractionEvent = Parameters<
  NonNullable<ComponentProps<typeof PopoverContent>['onInteractOutside']>
>[0];

export function EditDentistDialog(props: EditDentistDialogProps) {
  const { t } = useTranslation();
  const editDentistDialog = props.editDentistDialog;
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const selectedColor = useWatch({
    control: editDentistDialog.form.control,
    name: 'color'
  });
  const stopOutsideInteractionPropagation = (
    event: PopoverOutsideInteractionEvent
  ) => {
    event.stopPropagation();
    event.detail?.originalEvent.stopPropagation();
    event.detail?.originalEvent.stopImmediatePropagation();
  };
  const handleDialogOpenChange = (open: boolean) => {
    if (open) {
      return;
    }

    if (colorPickerOpen) {
      setColorPickerOpen(false);

      return;
    }

    editDentistDialog.closeDialog();
  };

  if (editDentistDialog.showDeleteConfirm) {
    return (
      <DeleteConfirmationDialog
        open={editDentistDialog.isOpen}
        onOpenChange={(open) => {
          if (!open) {
            editDentistDialog.closeDialog();
          }
        }}
        title={t('dentists.editDentistDialog.deleteConfirmTitle')}
        description={t('dentists.editDentistDialog.deleteConfirmDescription', {
          name: editDentistDialog.selectedDentist?.name
        })}
        icon={WarningIcon}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('dentists.editDentistDialog.deleteButton')}
        confirmVariant="destructive"
        onConfirm={editDentistDialog.handleDelete}
      >
        <div className="px-6 py-4">
          <p className="text-sm text-text-secondary">
            {t('dentists.editDentistDialog.deleteWarning')}
          </p>
        </div>
      </DeleteConfirmationDialog>
    );
  }

  return (
    <DialogWrapper
      open={editDentistDialog.isOpen}
      onOpenChange={handleDialogOpenChange}
      title={t('dentists.editDentistDialog.title')}
      icon={PencilSimpleIcon}
      hideFooter
    >
      <Form
        form={editDentistDialog.form}
        onSubmit={editDentistDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <div className="flex items-center gap-3 p-3 bg-background-surface rounded-lg border border-border-subtle">
            <UserAvatar
              name={editDentistDialog.selectedDentist?.name ?? ''}
              imageUrl={editDentistDialog.selectedDentist?.image}
              size="lg"
              style={{ backgroundColor: selectedColor }}
            />
            <div className="flex-1 min-w-0">
              <TruncateText as="p" className="font-medium text-text-primary">
                {editDentistDialog.selectedDentist?.name}
              </TruncateText>
              <TruncateText as="p" className="text-sm text-text-secondary">
                {editDentistDialog.selectedDentist?.email}
              </TruncateText>
            </div>
            <FormField
              control={editDentistDialog.form.control}
              name="color"
              render={({ field }) => (
                <Popover
                  open={colorPickerOpen}
                  onOpenChange={setColorPickerOpen}
                  modal
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="size-9 shrink-0 rounded-full border-2 border-border-default transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{ backgroundColor: field.value }}
                    />
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-64 p-0"
                    align="end"
                    onInteractOutside={stopOutsideInteractionPropagation}
                    onPointerDownOutside={stopOutsideInteractionPropagation}
                  >
                    <div className="flex flex-col gap-3 p-3">
                      <HexColorPicker
                        color={field.value}
                        onChange={field.onChange}
                        className="w-full!"
                      />
                      <div className="flex items-center gap-2">
                        <div
                          className="size-9 rounded-lg border border-border-default shrink-0 shadow-sm transition-colors duration-300"
                          style={{ backgroundColor: field.value }}
                        />
                        <div className="flex-1 flex items-center h-9 bg-background-base border border-border-default rounded-lg transition-colors focus-within:border-primary overflow-hidden">
                          <HexColorInput
                            color={field.value}
                            onChange={field.onChange}
                            prefixed
                            className="flex-1 h-full px-3 font-mono text-sm uppercase w-full bg-transparent outline-none text-text-primary"
                          />
                        </div>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              )}
            />
          </div>
          <FormField
            control={editDentistDialog.form.control}
            name="commissionRate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('dentists.editDentistDialog.commissionRateLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    max={100}
                    placeholder="0"
                    suffixIcon={
                      <PercentIcon weight="bold" className="size-4" />
                    }
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      field.onChange(value === '' ? null : parseFloat(value));
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <DialogCancelButton layout="grow">
            {t('common.cancel')}
          </DialogCancelButton>
          <Button type="submit" variant="primary" layout="grow">
            {t('common.saveChanges')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
