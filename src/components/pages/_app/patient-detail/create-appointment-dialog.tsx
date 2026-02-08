import { CalendarPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogStackWrapper } from '@/components/common/dialog-wrapper';
import { Form } from '@/components/common';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  DialogStack,
  DialogStackBody,
  DialogStackOverlay
} from '@/components/vendor/kibo-ui/dialog-stack';
import type { CreateAppointmentDialogHook } from '@/hooks/pages/_app/patient-detail/create-appointment-dialog';

interface CreateAppointmentDialogProps {
  createAppointmentDialog: CreateAppointmentDialogHook;
}

export function CreateAppointmentDialog(props: CreateAppointmentDialogProps) {
  const { t } = useTranslation();
  const { createAppointmentDialog } = props;

  const handleCloseDialog = () => {
    createAppointmentDialog.closeDialog();
  };

  const selectedPatientId = createAppointmentDialog.form.watch('patientId');
  const isCreateDisabled =
    !selectedPatientId || createAppointmentDialog.isSubmitting;

  return (
    <Form
      form={createAppointmentDialog.form}
      onSubmit={(e) => e.preventDefault()}
    >
      <DialogStack
        open={createAppointmentDialog.isOpen}
        onOpenChange={(open) => {
          if (!open && createAppointmentDialog.isOpen) {
            handleCloseDialog();
          }
        }}
        clickable
      >
        <DialogStackOverlay />
        <DialogStackBody>
          <DialogStackWrapper
            index={0}
            title={t(
              createAppointmentDialog.isEditMode
                ? 'patientDetail.createAppointmentDialog.editTitle'
                : 'patientDetail.createAppointmentDialog.title'
            )}
            icon={CalendarPlusIcon}
            showBackButton={true}
            backLabel={t('patientDetail.createAppointmentDialog.cancelButton')}
            onBack={handleCloseDialog}
            nextLabel={t(
              createAppointmentDialog.isEditMode
                ? 'patientDetail.createAppointmentDialog.updateButton'
                : 'patientDetail.createAppointmentDialog.createButton'
            )}
            nextDisabled={isCreateDisabled}
            onNext={() => createAppointmentDialog.onSubmit?.()}
          >
            <div className="flex flex-col gap-4 p-4">
              {!createAppointmentDialog.isPatientContext && (
                <FormField
                  control={createAppointmentDialog.form.control}
                  name="patientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>
                        {t('patientDetail.createAppointmentDialog.patientLabel')}
                      </FormLabel>
                      <Select
                        value={field.value ?? ''}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue
                              placeholder={t(
                                'patientDetail.createAppointmentDialog.patientPlaceholder'
                              )}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {createAppointmentDialog.patients.length ? (
                            createAppointmentDialog.patients.map((patient) => {
                              const patientName =
                                `${patient.firstName} ${patient.lastName}`.trim();
                              const label = patient.customId
                                ? `${patientName} (${patient.customId})`
                                : patientName;
                              return (
                                <SelectItem key={patient.id} value={patient.id}>
                                  {label}
                                </SelectItem>
                              );
                            })
                          ) : createAppointmentDialog.isPatientsLoading ? (
                            <SelectItem value="loading" disabled>
                              {t('commandPalette.loading')}
                            </SelectItem>
                          ) : (
                            <SelectItem value="empty" disabled>
                              {t('commandPalette.empty')}
                            </SelectItem>
                          )}
                          {createAppointmentDialog.isPatientsLoading &&
                            createAppointmentDialog.patients.length ? (
                            <SelectItem value="loading" disabled>
                              {t('commandPalette.loading')}
                            </SelectItem>
                          ) : null}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </DialogStackWrapper>
        </DialogStackBody>
      </DialogStack>
    </Form>
  );
}
