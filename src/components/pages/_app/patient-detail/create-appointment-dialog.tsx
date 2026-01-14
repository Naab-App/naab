import { useRef } from 'react';

import {
  CalendarIcon,
  CalendarPlusIcon,
  ClipboardTextIcon,
  PencilSimpleIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DateTimePicker } from '@/components/common/date-time-picker';
import { DialogStackWrapper } from '@/components/common/dialog-wrapper';
import { Form } from '@/components/common';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  DialogStack,
  DialogStackBody,
  DialogStackOverlay
} from '@/components/vendor/kibo-ui/dialog-stack';
import type { CreateAppointmentDialogHook } from '@/hooks/pages/_app/patient-detail/create-appointment-dialog';
import { formatDurationHumanReadable } from '@/utils/common';

interface CreateAppointmentDialogProps {
  createAppointmentDialog: CreateAppointmentDialogHook;
}

export function CreateAppointmentDialog(props: CreateAppointmentDialogProps) {
  const { t, i18n } = useTranslation();
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const isSaveDisabled =
    props.createAppointmentDialog.isSubmitting ||
    props.createAppointmentDialog.isPatientLoading ||
    !props.createAppointmentDialog.hasPatientSelected ||
    props.createAppointmentDialog.isLimitReached;

  const dialogTitle = props.createAppointmentDialog.isEditMode
    ? t('patientDetail.createAppointmentDialog.editTitle')
    : t('patientDetail.createAppointmentDialog.title');

  const dialogIcon = props.createAppointmentDialog.isEditMode
    ? PencilSimpleIcon
    : CalendarPlusIcon;

  const scheduledDateTime = props.createAppointmentDialog.form.watch('scheduledDateTime');
  const duration = props.createAppointmentDialog.form.watch('duration');
  const notes = props.createAppointmentDialog.form.watch('notes') ?? '';
  const charCount = notes.length;

  const durationDisplay = duration
    ? formatDurationHumanReadable(duration, i18n.language === 'ar' ? 'ar' : 'en')
    : '';

  const handleDateTimeChange = (date: Date) => {
    props.createAppointmentDialog.form.setValue('scheduledDateTime', date, {
      shouldDirty: true
    });
    // Also update the date and startTime fields for backwards compatibility
    const dateStr = date.toISOString().split('T')[0];
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    props.createAppointmentDialog.form.setValue('date', dateStr, {
      shouldDirty: true
    });
    props.createAppointmentDialog.form.setValue('startTime', `${hours}:${minutes}`, {
      shouldDirty: true
    });
    // Update end time based on duration
    if (duration) {
      const endDate = new Date(date.getTime() + duration * 60 * 1000);
      const endHours = String(endDate.getHours()).padStart(2, '0');
      const endMinutes = String(endDate.getMinutes()).padStart(2, '0');
      props.createAppointmentDialog.form.setValue('endTime', `${endHours}:${endMinutes}`, {
        shouldDirty: true
      });
    }
  };

  const handleDurationChange = (minutes: number) => {
    props.createAppointmentDialog.form.setValue('duration', minutes, {
      shouldDirty: true
    });
    // Update end time based on new duration
    if (scheduledDateTime) {
      const endDate = new Date(scheduledDateTime.getTime() + minutes * 60 * 1000);
      const endHours = String(endDate.getHours()).padStart(2, '0');
      const endMinutes = String(endDate.getMinutes()).padStart(2, '0');
      props.createAppointmentDialog.form.setValue('endTime', `${endHours}:${endMinutes}`, {
        shouldDirty: true
      });
    }
  };

  const handleCloseDialog = () => {
    props.createAppointmentDialog.closeDialog();
  };

  return (
    <Form
      form={props.createAppointmentDialog.form}
      onSubmit={props.createAppointmentDialog.onSubmit}
    >
      <DialogStack
        open={props.createAppointmentDialog.isOpen}
        onOpenChange={(open) => {
          if (!open && props.createAppointmentDialog.isOpen) {
            props.createAppointmentDialog.closeDialog();
          }
        }}
        clickable
      >
        <DialogStackOverlay />
        <DialogStackBody>
            <DialogStackWrapper
            index={0}
            title={dialogTitle}
            icon={dialogIcon}
            isLoading={props.createAppointmentDialog.isSubmitting}
            showBackButton={true}
            backLabel={t('patientDetail.createAppointmentDialog.cancelButton')}
            onBack={handleCloseDialog}
            nextLabel={t('patientDetail.createAppointmentDialog.saveButton')}
            nextDisabled={isSaveDisabled}
            nextDisabledReason={props.createAppointmentDialog.isLimitReached ? props.createAppointmentDialog.appointmentLimit.message : null}
            onNext={() => props.createAppointmentDialog.onSubmit()}
          >
            <div className="space-y-4 p-4 max-h-[60vh] overflow-y-auto">
              {props.createAppointmentDialog.isLimitReached && (
                <Alert variant="destructive">
                  <WarningCircleIcon weight="bold" className="size-4" />
                  <AlertDescription>
                    {props.createAppointmentDialog.appointmentLimit.message}
                  </AlertDescription>
                </Alert>
              )}
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="patientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.patientLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={props.createAppointmentDialog.isSubmitting}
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
                        {props.createAppointmentDialog.patients.length ? (
                          props.createAppointmentDialog.patients.map((patient) => {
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
                        ) : props.createAppointmentDialog.isPatientsLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="empty" disabled>
                            {t('commandPalette.empty')}
                          </SelectItem>
                        )}
                        {props.createAppointmentDialog.isPatientsLoading &&
                        props.createAppointmentDialog.patients.length ? (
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
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="dentistId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.dentistLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={props.createAppointmentDialog.isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={t(
                              'patientDetail.createAppointmentDialog.dentistPlaceholder'
                            )}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {props.createAppointmentDialog.dentists.length ? (
                          props.createAppointmentDialog.dentists.map((dentist) => (
                            <SelectItem key={dentist.id} value={dentist.id}>
                              {dentist.name}
                            </SelectItem>
                          ))
                        ) : props.createAppointmentDialog.isDentistsLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="empty" disabled>
                            {t('commandPalette.empty')}
                          </SelectItem>
                        )}
                        {props.createAppointmentDialog.isDentistsLoading &&
                        props.createAppointmentDialog.dentists.length ? (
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
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="branchId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.branchLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={props.createAppointmentDialog.isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={t(
                              'patientDetail.createAppointmentDialog.branchPlaceholder'
                            )}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {props.createAppointmentDialog.branches.length ? (
                          props.createAppointmentDialog.branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>
                              {branch.name}
                            </SelectItem>
                          ))
                        ) : props.createAppointmentDialog.isBranchesLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="empty" disabled>
                            {t('commandPalette.empty')}
                          </SelectItem>
                        )}
                        {props.createAppointmentDialog.isBranchesLoading &&
                        props.createAppointmentDialog.branches.length ? (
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
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="treatmentPlanId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.treatmentPlanLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={
                        props.createAppointmentDialog.isSubmitting ||
                        !props.createAppointmentDialog.hasPatientSelected
                      }
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <div className="flex items-center gap-2">
                            <ClipboardTextIcon size={18} weight="regular" className="text-text-tertiary shrink-0" />
                            <SelectValue
                              placeholder={t(
                                'patientDetail.createAppointmentDialog.treatmentPlanPlaceholder'
                              )}
                            />
                          </div>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {props.createAppointmentDialog.treatmentPlans.length ? (
                          props.createAppointmentDialog.treatmentPlans.map((plan) => (
                            <SelectItem key={plan.id} value={plan.id}>
                              <div className="flex items-center gap-2">
                                <span>{plan.title}</span>
                                <span className="text-xs text-text-tertiary capitalize">
                                  ({plan.status === 'in_progress' ? (i18n.language === 'ar' ? 'قيد التنفيذ' : 'In Progress') : (i18n.language === 'ar' ? 'معلق' : 'Pending')})
                                </span>
                              </div>
                            </SelectItem>
                          ))
                        ) : props.createAppointmentDialog.isTreatmentPlansLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : props.createAppointmentDialog.hasPatientSelected ? (
                          <SelectItem value="empty" disabled>
                            {t('patientDetail.createAppointmentDialog.noTreatmentPlans')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="select-patient" disabled>
                            {t('patientDetail.createAppointmentDialog.patientPlaceholder')}
                          </SelectItem>
                        )}
                        {props.createAppointmentDialog.isTreatmentPlansLoading &&
                        props.createAppointmentDialog.treatmentPlans.length ? (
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
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.titleLabel')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t(
                          'patientDetail.createAppointmentDialog.titlePlaceholder'
                        )}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>
                        {t('patientDetail.createAppointmentDialog.notesLabel')}
                      </FormLabel>
                      <span className="text-xs text-text-tertiary">
                        {charCount}/200
                      </span>
                    </div>
                    <FormControl>
                      <Textarea
                        placeholder={t(
                          'patientDetail.createAppointmentDialog.notesPlaceholder'
                        )}
                        className="min-h-20 resize-none"
                        maxLength={200}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormItem>
                <FormLabel>
                  {t('patientDetail.createAppointmentDialog.dateTimeLabel')}
                </FormLabel>
                <Button
                  ref={dateTimePickerTriggerRef}
                  type="button"
                  variant="outline"
                  size="lgp"
                  className="w-full justify-start text-sm font-normal px-3 gap-2"
                  onClick={() => props.createAppointmentDialog.setIsDateTimePickerOpen(true)}
                >
                  <CalendarIcon size={18} weight="regular" />
                  {scheduledDateTime ? (
                    <span>
                      {scheduledDateTime.toLocaleDateString(
                        i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                        {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        }
                      )}
                      {', '}
                      {i18n.language === 'ar' ? 'الساعة' : 'at'}{' '}
                      {scheduledDateTime.toLocaleTimeString(
                        i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                        {
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true
                        }
                      )}
                    </span>
                  ) : (
                    <span className="text-text-tertiary">
                      {t('patientDetail.createAppointmentDialog.dateTimePlaceholder')}
                    </span>
                  )}
                </Button>
                {scheduledDateTime && durationDisplay && (
                  <button
                    type="button"
                    onClick={() => props.createAppointmentDialog.setIsDateTimePickerOpen(true)}
                    className="text-xs flex justify-start items-start font-semibold text-primary ms-2 -mt-1 cursor-pointer"
                  >
                    {i18n.language === 'ar' ? 'لمدة' : 'Duration:'}{' '}
                    {durationDisplay}
                  </button>
                )}
                <DateTimePicker
                  open={props.createAppointmentDialog.isDateTimePickerOpen}
                  onOpenChange={props.createAppointmentDialog.setIsDateTimePickerOpen}
                  value={scheduledDateTime}
                  onChange={handleDateTimeChange}
                  duration={duration}
                  onDurationChange={handleDurationChange}
                  triggerRef={dateTimePickerTriggerRef}
                />
              </FormItem>
            </div>
          </DialogStackWrapper>
        </DialogStackBody>
      </DialogStack>
    </Form>
  );
}
