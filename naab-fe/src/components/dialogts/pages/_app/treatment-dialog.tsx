import { TREATMENT_SCOPES } from '@naab/shared/clinical';
import { CaretDownIcon, ToothIcon } from '@phosphor-icons/react';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { useTranslation } from 'react-i18next';
import { CardSelect } from '@/components/common/card-select';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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

interface TreatmentDialogProps {
  treatmentDialog: TreatmentsHook['treatmentDialog'];
}

export function TreatmentDialog(props: TreatmentDialogProps) {
  const { t } = useTranslation();
  const dialog = props.treatmentDialog;
  const title = dialog.isEditMode
    ? t('treatments.addTreatmentDialog.editTitle')
    : t('treatments.addTreatmentDialog.title');
  const scopeOptions = TREATMENT_SCOPES.map((scope) => ({
    value: scope,
    label: t(`treatments.scope.${scope}`)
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
      icon={ToothIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={
        dialog.isEditMode ? t('common.saveChanges') : t('common.create')
      }
      confirmType="submit"
      isLoading={dialog.isSubmitting}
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
                  {t('treatments.addTreatmentDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="off"
                    autoFocus
                    disabled={dialog.isSubmitting}
                    placeholder={t(
                      'treatments.addTreatmentDialog.namePlaceholder'
                    )}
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
                      value={
                        field.value === undefined ||
                        field.value === null ||
                        field.value === ''
                          ? ''
                          : String(field.value)
                      }
                      onChange={(event) => {
                        const nextValue = event.target.value.replace(
                          /[^0-9]/g,
                          ''
                        );
                        field.onChange(
                          nextValue === '' ? '' : Number(nextValue)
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
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <span
                              className="size-6 rounded-full border border-black/10 shadow-sm"
                              style={{ backgroundColor: field.value }}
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
          <FormField
            control={dialog.form.control}
            name="scope"
            render={({ field }) => (
              <FormItem>
                <FormLabel
                  required
                  hint={t('treatments.addTreatmentDialog.scopeHint')}
                >
                  {t('treatments.addTreatmentDialog.scopeLabel')}
                </FormLabel>
                <FormControl>
                  <CardSelect
                    options={scopeOptions}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={dialog.isSubmitting}
                  />
                </FormControl>
                {dialog.isEditMode ? (
                  <p className="text-xs text-text-tertiary">
                    {t('treatments.addTreatmentDialog.scopeEditHint')}
                  </p>
                ) : null}
                <FormMessage />
              </FormItem>
            )}
          />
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
                        onCheckedChange={(checked) => field.onChange(!!checked)}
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
