import {
  CalendarPlusIcon,
  ClipboardTextIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogStackWrapper } from '@/components/common/dialog-wrapper';
import { Form, TruncateText } from '@/components/common';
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
  const handleCloseDialog = () => {
    props.createAppointmentDialog.closeDialog();
  };
  return (
    <SelectTreatmentPlanDialog
      createAppointmentDialog={props.createAppointmentDialog}
      t={t}
      onClose={handleCloseDialog}
    />
  );
}

interface SelectTreatmentPlanDialogProps {
  createAppointmentDialog: CreateAppointmentDialogHook;
  t: ReturnType<typeof useTranslation>['t'];
  onClose: () => void;
}

function SelectTreatmentPlanDialog(props: SelectTreatmentPlanDialogProps) {
  const { createAppointmentDialog, t, onClose } = props;
  const selectedPatientId = createAppointmentDialog.form.watch('patientId');
  const selectedTreatmentPlanId =
    createAppointmentDialog.form.watch('treatmentPlanId');
  const hasNoTreatmentPlans = createAppointmentDialog.hasNoTreatmentPlans;
  const isContinueDisabled =
    !selectedPatientId ||
    (!selectedTreatmentPlanId && !hasNoTreatmentPlans) ||
    createAppointmentDialog.isTreatmentPlansLoading;
  return (
    <Form
      form={createAppointmentDialog.form}
      onSubmit={(e) => e.preventDefault()}
    >
      <DialogStack
        open={createAppointmentDialog.isOpen}
        onOpenChange={(open) => {
          if (!open && createAppointmentDialog.isOpen) {
            onClose();
          }
        }}
        clickable
      >
        <DialogStackOverlay />
        <DialogStackBody>
          <DialogStackWrapper
            index={0}
            title={t(
              'patientDetail.createAppointmentDialog.selectTreatmentPlanTitle'
            )}
            icon={CalendarPlusIcon}
            showBackButton={true}
            backLabel={t('patientDetail.createAppointmentDialog.cancelButton')}
            onBack={onClose}
            nextLabel={t(
              'patientDetail.createAppointmentDialog.continueToTreatmentPlan'
            )}
            nextDisabled={isContinueDisabled}
            onNext={() =>
              createAppointmentDialog.handleContinueToTreatmentPlan()
            }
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
              <FormField
                control={createAppointmentDialog.form.control}
                name="treatmentPlanId"
                render={({ field }) => (
                  <FormItem
                    className={
                      !createAppointmentDialog.hasPatientSelected
                        ? 'opacity-50'
                        : ''
                    }
                  >
                    <FormLabel>
                      {t(
                        'patientDetail.createAppointmentDialog.treatmentPlanLabel'
                      )}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={!createAppointmentDialog.hasPatientSelected || hasNoTreatmentPlans}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <ClipboardTextIcon
                              size={18}
                              weight="regular"
                              className="text-text-tertiary shrink-0"
                            />
                            <TruncateText className={`text-start ${!field.value ? 'text-text-tertiary' : ''}`}>
                              {field.value ? (
                                <SelectValue
                                  placeholder={
                                    hasNoTreatmentPlans
                                      ? t(
                                        'patientDetail.createAppointmentDialog.noTreatmentPlansPlaceholder'
                                      )
                                      : t(
                                        'patientDetail.createAppointmentDialog.treatmentPlanPlaceholder'
                                      )
                                  }
                                />
                              ) : hasNoTreatmentPlans ? (
                                t(
                                  'patientDetail.createAppointmentDialog.noTreatmentPlansPlaceholder'
                                )
                              ) : (
                                t(
                                  'patientDetail.createAppointmentDialog.treatmentPlanPlaceholder'
                                )
                              )}
                            </TruncateText>
                          </div>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {createAppointmentDialog.treatmentPlans.length ? (
                          createAppointmentDialog.treatmentPlans.map((plan) => (
                            <SelectItem key={plan.id} value={plan.id}>
                              {plan.title}
                            </SelectItem>
                          ))
                        ) : createAppointmentDialog.isTreatmentPlansLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : createAppointmentDialog.hasPatientSelected ? (
                          <SelectItem value="empty" disabled>
                            {t(
                              'patientDetail.createAppointmentDialog.noTreatmentPlans'
                            )}
                          </SelectItem>
                        ) : (
                          <SelectItem value="select-patient" disabled>
                            {t(
                              'patientDetail.createAppointmentDialog.patientPlaceholder'
                            )}
                          </SelectItem>
                        )}
                        {createAppointmentDialog.isTreatmentPlansLoading &&
                          createAppointmentDialog.treatmentPlans.length ? (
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
            </div>
          </DialogStackWrapper>
        </DialogStackBody>
      </DialogStack>
    </Form>
  );
}
