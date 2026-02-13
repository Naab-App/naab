import { CalendarPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Form } from '@/components/common';
import { DialogStackWrapper } from '@/components/common/dialog-wrapper';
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
import type { CreateVisitDialogHook } from '@/hooks/pages/_app/patient-detail/create-visit-dialog';

interface CreateVisitDialogProps {
  createVisitDialog: CreateVisitDialogHook;
}

export function CreateVisitDialog(props: CreateVisitDialogProps) {
  const { t } = useTranslation();
  const { createVisitDialog } = props;

  const handleCloseDialog = () => {
    createVisitDialog.closeDialog();
  };

  const selectedPatientId = createVisitDialog.form.watch('patientId');
  const isCreateDisabled = !selectedPatientId || createVisitDialog.isSubmitting;

  return (
    <Form form={createVisitDialog.form} onSubmit={(e) => e.preventDefault()}>
      <DialogStack
        open={createVisitDialog.isOpen}
        onOpenChange={(open) => {
          if (!open && createVisitDialog.isOpen) {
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
              createVisitDialog.isEditMode
                ? 'patientDetail.createVisitDialog.editTitle'
                : 'patientDetail.createVisitDialog.title',
              createVisitDialog.isEditMode ? 'Edit Visit' : 'New Visit'
            )}
            icon={CalendarPlusIcon}
            showBackButton
            backLabel={t(
              'patientDetail.createVisitDialog.cancelButton',
              'Cancel'
            )}
            onBack={handleCloseDialog}
            nextLabel={t(
              createVisitDialog.isEditMode
                ? 'patientDetail.createVisitDialog.updateButton'
                : 'patientDetail.createVisitDialog.createButton',
              createVisitDialog.isEditMode ? 'Update' : 'Create'
            )}
            nextDisabled={isCreateDisabled}
            onNext={() => createVisitDialog.onSubmit?.()}
          >
            <div className="flex flex-col gap-4 p-4">
              {!createVisitDialog.isPatientContext && (
                <FormField
                  control={createVisitDialog.form.control as never}
                  name="patientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>
                        {t(
                          'patientDetail.createVisitDialog.patientLabel',
                          'Patient'
                        )}
                      </FormLabel>
                      <Select
                        value={field.value ?? ''}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue
                              placeholder={t(
                                'patientDetail.createVisitDialog.patientPlaceholder',
                                'Select a patient'
                              )}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {createVisitDialog.patients.length ? (
                            createVisitDialog.patients.map((patient) => {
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
                          ) : createVisitDialog.isPatientsLoading ? (
                            <SelectItem value="loading" disabled>
                              {t('commandPalette.loading', 'Loading...')}
                            </SelectItem>
                          ) : (
                            <SelectItem value="empty" disabled>
                              {t('commandPalette.empty', 'No data')}
                            </SelectItem>
                          )}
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
