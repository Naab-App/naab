import { useRef, useState } from 'react';

import { CalendarIcon, PencilSimpleIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  DateTimePicker,
  DialogWrapper,
  Form,
  GenderSelect,
  PhoneInput
} from '@/components/common';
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
import type { UseEditPatientDialogHook } from '@/hooks/pages/_app/patient-detail/edit-patient-dialog';
import { cn } from '@/utils/common';

interface EditPatientDialogProps {
  props: {
    editPatientDialog: UseEditPatientDialogHook;
  };
}

export function EditPatientDialog(props: EditPatientDialogProps) {
  const { t, i18n } = useTranslation();
  const editPatientDialog = props.props.editPatientDialog;
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const formatDisplayDate = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleDateString(i18n.language === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <DialogWrapper
      open={editPatientDialog.isOpen}
      onOpenChange={editPatientDialog.closeDialog}
      title={t('patientDetail.editPatientDialog.title')}
      icon={PencilSimpleIcon}
      isLoading={editPatientDialog.isSubmitting}
      hideFooter
      onEnterSubmit={editPatientDialog.onSubmit}
      isEnterDisabled={() => editPatientDialog.isSubmitting}
    >
      <Form
        form={editPatientDialog.form}
        onSubmit={editPatientDialog.onSubmit}
        className="space-y-0"
      >
        <div className="grid gap-5 px-6 text-center">
          <FormField
            control={editPatientDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t('patients.addPatientDialog.namePlaceholder')}
                    disabled={editPatientDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={editPatientDialog.form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.phoneLabel')}
                </FormLabel>
                <FormControl>
                  <PhoneInput
                    placeholder={t(
                      'patients.addPatientDialog.phonePlaceholder'
                    )}
                    disabled={editPatientDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={editPatientDialog.form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.genderLabel')}
                </FormLabel>
                <FormControl>
                  <GenderSelect
                    value={field.value}
                    onChange={field.onChange}
                    disabled={editPatientDialog.isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={editPatientDialog.form.control}
            name="dateOfBirth"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patients.addPatientDialog.dateOfBirthLabel')}
                </FormLabel>
                <FormControl>
                  <Button
                    ref={datePickerTriggerRef}
                    type="button"
                    variant="outline"
                    disabled={editPatientDialog.isSubmitting}
                    onClick={() => setIsDatePickerOpen(true)}
                    className={cn(
                      'w-full justify-start text-start font-normal group',
                      !field.value && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="size-4 text-muted-foreground" />
                    <span className="flex-1">
                      {field.value
                        ? formatDisplayDate(field.value)
                        : t('patients.addPatientDialog.dateOfBirthPlaceholder')}
                    </span>
                    {field.value && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          field.onChange(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            field.onChange(null);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 hover:text-foreground transition-opacity"
                      >
                        <XIcon className="size-4 text-muted-foreground" />
                      </span>
                    )}
                  </Button>
                </FormControl>
                <DateTimePicker
                  mode="date"
                  showDuration={false}
                  open={isDatePickerOpen}
                  onOpenChange={setIsDatePickerOpen}
                  value={field.value}
                  onChange={field.onChange}
                  triggerRef={datePickerTriggerRef}
                />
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
              disabled={editPatientDialog.isSubmitting}
            >
              {t('patients.addPatientDialog.cancelButton')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={editPatientDialog.isSubmitting}
          >
            {t('patientDetail.editPatientDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
