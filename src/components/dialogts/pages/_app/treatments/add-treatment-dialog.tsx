import { CaretDownIcon, ToothIcon } from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';

interface AddTreatmentDialogProps {
  addTreatmentDialog: TreatmentsHook['addTreatmentDialog'];
}

export function AddTreatmentDialog(props: AddTreatmentDialogProps) {
  const { t } = useTranslation();
  const dialog = props.addTreatmentDialog;
  const title = dialog.isEditMode
    ? t('treatments.addTreatmentDialog.editTitle')
    : t('treatments.addTreatmentDialog.title');

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.closeDialog}
      title={title}
      icon={ToothIcon}
      isLoading={dialog.isSubmitting}
      hideFooter
      onEnterSubmit={dialog.onSubmit}
      isEnterDisabled={() => dialog.isSubmitting}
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
                  {t('treatments.addTreatmentDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t(
                      'treatments.addTreatmentDialog.namePlaceholder'
                    )}
                    disabled={dialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={dialog.form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>
                    {t('treatments.addTreatmentDialog.priceLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      inputMode="decimal"
                      disabled={dialog.isSubmitting}
                      value={
                        field.value === undefined || field.value === null
                          ? ''
                          : String(field.value)
                      }
                      onChange={(event) => {
                        const nextValue = event.target.value.replace(
                          /[^0-9]/g,
                          ''
                        );
                        field.onChange(
                          nextValue === '' ? undefined : Number(nextValue)
                        );
                      }}
                      placeholder={t(
                        'treatments.addTreatmentDialog.pricePlaceholder'
                      )}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={dialog.form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>
                    {t('treatments.addTreatmentDialog.colorLabel')}
                  </FormLabel>
                  <FormControl>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 w-full justify-between rounded-lg px-3"
                          disabled={dialog.isSubmitting}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <span
                              className="size-6 rounded-full border border-black/10 shadow-sm"
                              style={{ backgroundColor: field.value }}
                              aria-hidden
                            />
                            <span className="font-mono text-sm uppercase text-text-primary">
                              {field.value}
                            </span>
                          </span>
                          <CaretDownIcon className="size-4 text-text-tertiary" />
                          <span className="sr-only">
                            {t(
                              'treatments.addTreatmentDialog.colorPickerLabel'
                            )}
                          </span>
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-0" align="start">
                        <div className="flex flex-col">
                          <div className="p-3">
                            <HexColorPicker
                              color={field.value}
                              onChange={(nextColor) =>
                                field.onChange(nextColor.toUpperCase())
                              }
                              className="w-full!"
                            />
                          </div>
                          <div className="px-3 pb-3">
                            <div className="flex items-center h-10 rounded-lg border border-border-default bg-background-base overflow-hidden">
                              <HexColorInput
                                color={field.value}
                                onChange={(nextColor) =>
                                  field.onChange(nextColor.toUpperCase())
                                }
                                prefixed
                                className="w-full h-full px-3 font-mono text-sm uppercase bg-transparent outline-none text-text-primary"
                              />
                            </div>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {dialog.isEditMode && (
            <FormField
              control={dialog.form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('treatments.addTreatmentDialog.statusLabel')}
                  </FormLabel>
                  <FormControl>
                    <label className="inline-flex cursor-pointer items-center gap-3 rounded-lg border border-border-default bg-background-surface px-3 py-2.5">
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) =>
                          field.onChange(Boolean(checked))
                        }
                        disabled={dialog.isSubmitting}
                      />
                      <span className="text-sm text-text-primary">
                        {field.value
                          ? t('treatments.status.active')
                          : t('treatments.status.inactive')}
                      </span>
                    </label>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={dialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={dialog.isSubmitting}
          >
            {dialog.isEditMode
              ? t('treatments.addTreatmentDialog.saveButton')
              : t('treatments.addTreatmentDialog.createButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
