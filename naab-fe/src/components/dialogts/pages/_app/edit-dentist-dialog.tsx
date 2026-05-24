import { type ComponentProps, useState } from 'react';
import { PencilSimpleIcon, PercentIcon } from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { UserAvatar } from '@/components/ui/avatar';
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

  return (
    <DialogWrapper
      open={editDentistDialog.isOpen}
      onOpenChange={handleDialogOpenChange}
      title={t('dentists.editDentistDialog.title')}
      icon={PencilSimpleIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.saveChanges')}
      confirmType="submit"
    >
      <DialogWrapperForm
        form={editDentistDialog.form}
        onSubmit={editDentistDialog.onSubmit}
      >
        <div className="grid gap-5 px-6">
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
                    className="flex min-w-0 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-lg border border-border-subtle bg-background-surface p-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UserAvatar
                      name={editDentistDialog.selectedDentist?.name ?? ''}
                      imageUrl={editDentistDialog.selectedDentist?.image}
                      color={selectedColor}
                      size="lg"
                    />
                    <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
                      <TruncateText
                        as="p"
                        className="font-medium text-text-primary"
                      >
                        {editDentistDialog.selectedDentist?.name}
                      </TruncateText>
                      <TruncateText
                        as="p"
                        className="text-sm text-text-secondary"
                      >
                        {editDentistDialog.selectedDentist?.email}
                      </TruncateText>
                    </div>
                    <div
                      className="size-9 shrink-0 rounded-full border-2 border-border-default"
                      style={{ backgroundColor: field.value }}
                    />
                  </button>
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
          <FormField
            control={editDentistDialog.form.control}
            name="commissionRate"
            render={({ field }) => (
              <FormItem>
                <FormLabel
                  hint={t('dentists.editDentistDialog.commissionRateHint')}
                >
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
