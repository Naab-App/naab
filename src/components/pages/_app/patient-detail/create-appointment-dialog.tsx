import { useRef } from 'react';
import {
  ArrowRightIcon,
  CalendarIcon,
  CalendarPlusIcon,
  ClipboardTextIcon,
  PencilSimpleIcon,
  PlusIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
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
  const isEditMode = props.createAppointmentDialog.isEditMode;
  const handleCloseDialog = () => {
    props.createAppointmentDialog.closeDialog();
  };
  if (isEditMode) {
    return (
      <EditAppointmentDialog
        createAppointmentDialog={props.createAppointmentDialog}
        dateTimePickerTriggerRef={dateTimePickerTriggerRef}
        t={t}
        i18n={i18n}
        onClose={handleCloseDialog}
      />
    );
  }
  return (
    <SelectTreatmentPlanDialog
      createAppointmentDialog={props.createAppointmentDialog}
      t={t}
      i18n={i18n}
      onClose={handleCloseDialog}
    />
  );
}

interface SelectTreatmentPlanDialogProps {
  createAppointmentDialog: CreateAppointmentDialogHook;
  t: ReturnType<typeof useTranslation>['t'];
  i18n: ReturnType<typeof useTranslation>['i18n'];
  onClose: () => void;
}

function SelectTreatmentPlanDialog(props: SelectTreatmentPlanDialogProps) {
  const { createAppointmentDialog, t, i18n, onClose } = props;
  const selectedPatientId = createAppointmentDialog.form.watch('patientId');
  const selectedTreatmentPlanId = createAppointmentDialog.form.watch('treatmentPlanId');
  const isContinueDisabled =
    !selectedPatientId ||
    !selectedTreatmentPlanId ||
    createAppointmentDialog.isTreatmentPlansLoading;
  const hasNoTreatmentPlans =
    createAppointmentDialog.hasPatientSelected &&
    !createAppointmentDialog.isTreatmentPlansLoading &&
    createAppointmentDialog.treatmentPlans.length === 0;
  return (
    <Form form={createAppointmentDialog.form} onSubmit={(e) => e.preventDefault()}>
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
            title={t('patientDetail.createAppointmentDialog.selectTreatmentPlanTitle')}
            icon={CalendarPlusIcon}
            showBackButton={true}
            backLabel={t('patientDetail.createAppointmentDialog.cancelButton')}
            onBack={onClose}
            nextLabel={t('patientDetail.createAppointmentDialog.continueToTreatmentPlan')}
            nextDisabled={isContinueDisabled}
            nextIcon={i18n.dir() === 'rtl' ? undefined : ArrowRightIcon}
            onNext={() => createAppointmentDialog.handleContinueToTreatmentPlan()}
          >
            <div className="space-y-4 p-4">
              <p className="text-sm text-text-secondary">
                {t('patientDetail.createAppointmentDialog.selectTreatmentPlanDescription')}
              </p>
              <FormField
                control={createAppointmentDialog.form.control}
                name="patientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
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
              <FormField
                control={createAppointmentDialog.form.control}
                name="treatmentPlanId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.treatmentPlanLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={!createAppointmentDialog.hasPatientSelected}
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
                        {createAppointmentDialog.treatmentPlans.length ? (
                          createAppointmentDialog.treatmentPlans.map((plan) => (
                            <SelectItem key={plan.id} value={plan.id}>
                              <div className="flex items-center gap-2">
                                <span>{plan.title}</span>
                                <span className="text-xs text-text-tertiary capitalize">
                                  ({plan.status === 'in_progress' ? (i18n.language === 'ar' ? 'قيد التنفيذ' : 'In Progress') : (i18n.language === 'ar' ? 'معلق' : 'Pending')})
                                </span>
                              </div>
                            </SelectItem>
                          ))
                        ) : createAppointmentDialog.isTreatmentPlansLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : createAppointmentDialog.hasPatientSelected ? (
                          <SelectItem value="empty" disabled>
                            {t('patientDetail.createAppointmentDialog.noTreatmentPlans')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="select-patient" disabled>
                            {t('patientDetail.createAppointmentDialog.patientPlaceholder')}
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
              {hasNoTreatmentPlans && selectedPatientId && (
                <Alert>
                  <WarningCircleIcon weight="bold" className="size-4" />
                  <AlertDescription className="flex flex-col gap-2">
                    <span>{t('patientDetail.createAppointmentDialog.noTreatmentPlansMessage')}</span>
                    <Link
                      to="/treatment-plan/$patientId/$treatmentPlanId"
                      params={{ patientId: selectedPatientId, treatmentPlanId: 'new' }}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-primary font-medium hover:underline"
                    >
                      <PlusIcon size={16} weight="bold" />
                      {t('patientDetail.createAppointmentDialog.createTreatmentPlanLink')}
                    </Link>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </DialogStackWrapper>
        </DialogStackBody>
      </DialogStack>
    </Form>
  );
}

interface EditAppointmentDialogProps {
  createAppointmentDialog: CreateAppointmentDialogHook;
  dateTimePickerTriggerRef: React.RefObject<HTMLButtonElement | null>;
  t: ReturnType<typeof useTranslation>['t'];
  i18n: ReturnType<typeof useTranslation>['i18n'];
  onClose: () => void;
}

function EditAppointmentDialog(props: EditAppointmentDialogProps) {
  const { createAppointmentDialog, dateTimePickerTriggerRef, t, i18n, onClose } = props;
  const isSaveDisabled =
    createAppointmentDialog.isSubmitting ||
    createAppointmentDialog.isPatientLoading ||
    !createAppointmentDialog.hasPatientSelected ||
    createAppointmentDialog.isLimitReached;
  const scheduledDateTime = createAppointmentDialog.form.watch('scheduledDateTime');
  const duration = createAppointmentDialog.form.watch('duration');
  const notes = createAppointmentDialog.form.watch('notes') ?? '';
  const charCount = notes.length;
  const durationDisplay = duration
    ? formatDurationHumanReadable(duration, i18n.language === 'ar' ? 'ar' : 'en')
    : '';
  const handleDateTimeChange = (date: Date) => {
    createAppointmentDialog.form.setValue('scheduledDateTime', date, {
      shouldDirty: true
    });
    const dateStr = date.toISOString().split('T')[0];
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    createAppointmentDialog.form.setValue('date', dateStr, {
      shouldDirty: true
    });
    createAppointmentDialog.form.setValue('startTime', `${hours}:${minutes}`, {
      shouldDirty: true
    });
    if (duration) {
      const endDate = new Date(date.getTime() + duration * 60 * 1000);
      const endHours = String(endDate.getHours()).padStart(2, '0');
      const endMinutes = String(endDate.getMinutes()).padStart(2, '0');
      createAppointmentDialog.form.setValue('endTime', `${endHours}:${endMinutes}`, {
        shouldDirty: true
      });
    }
  };
  const handleDurationChange = (minutes: number) => {
    createAppointmentDialog.form.setValue('duration', minutes, {
      shouldDirty: true
    });
    if (scheduledDateTime) {
      const endDate = new Date(scheduledDateTime.getTime() + minutes * 60 * 1000);
      const endHours = String(endDate.getHours()).padStart(2, '0');
      const endMinutes = String(endDate.getMinutes()).padStart(2, '0');
      createAppointmentDialog.form.setValue('endTime', `${endHours}:${endMinutes}`, {
        shouldDirty: true
      });
    }
  };
  return (
    <Form
      form={createAppointmentDialog.form}
      onSubmit={createAppointmentDialog.onSubmit}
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
            title={t('patientDetail.createAppointmentDialog.editTitle')}
            icon={PencilSimpleIcon}
            isLoading={createAppointmentDialog.isSubmitting}
            showBackButton={true}
            backLabel={t('patientDetail.createAppointmentDialog.cancelButton')}
            onBack={onClose}
            nextLabel={t('patientDetail.createAppointmentDialog.saveButton')}
            nextDisabled={isSaveDisabled}
            nextDisabledReason={createAppointmentDialog.isLimitReached ? createAppointmentDialog.appointmentLimit.message : null}
            onNext={() => createAppointmentDialog.onSubmit()}
          >
            <div className="space-y-4 p-4 max-h-[60vh] overflow-y-auto">
              {createAppointmentDialog.isLimitReached && (
                <Alert variant="destructive">
                  <WarningCircleIcon weight="bold" className="size-4" />
                  <AlertDescription>
                    {createAppointmentDialog.appointmentLimit.message}
                  </AlertDescription>
                </Alert>
              )}
              <FormField
                control={createAppointmentDialog.form.control}
                name="patientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.patientLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={createAppointmentDialog.isSubmitting}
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
              <FormField
                control={createAppointmentDialog.form.control}
                name="dentistId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.dentistLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={createAppointmentDialog.isSubmitting}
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
                        {createAppointmentDialog.dentists.length ? (
                          createAppointmentDialog.dentists.map((dentist) => (
                            <SelectItem key={dentist.id} value={dentist.id}>
                              {dentist.name}
                            </SelectItem>
                          ))
                        ) : createAppointmentDialog.isDentistsLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="empty" disabled>
                            {t('commandPalette.empty')}
                          </SelectItem>
                        )}
                        {createAppointmentDialog.isDentistsLoading &&
                        createAppointmentDialog.dentists.length ? (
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
                control={createAppointmentDialog.form.control}
                name="branchId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.createAppointmentDialog.branchLabel')}
                    </FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={createAppointmentDialog.isSubmitting}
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
                        {createAppointmentDialog.branches.length ? (
                          createAppointmentDialog.branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>
                              {branch.name}
                            </SelectItem>
                          ))
                        ) : createAppointmentDialog.isBranchesLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="empty" disabled>
                            {t('commandPalette.empty')}
                          </SelectItem>
                        )}
                        {createAppointmentDialog.isBranchesLoading &&
                        createAppointmentDialog.branches.length ? (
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
                control={createAppointmentDialog.form.control}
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
                        createAppointmentDialog.isSubmitting ||
                        !createAppointmentDialog.hasPatientSelected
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
                        {createAppointmentDialog.treatmentPlans.length ? (
                          createAppointmentDialog.treatmentPlans.map((plan) => (
                            <SelectItem key={plan.id} value={plan.id}>
                              <div className="flex items-center gap-2">
                                <span>{plan.title}</span>
                                <span className="text-xs text-text-tertiary capitalize">
                                  ({plan.status === 'in_progress' ? (i18n.language === 'ar' ? 'قيد التنفيذ' : 'In Progress') : (i18n.language === 'ar' ? 'معلق' : 'Pending')})
                                </span>
                              </div>
                            </SelectItem>
                          ))
                        ) : createAppointmentDialog.isTreatmentPlansLoading ? (
                          <SelectItem value="loading" disabled>
                            {t('commandPalette.loading')}
                          </SelectItem>
                        ) : createAppointmentDialog.hasPatientSelected ? (
                          <SelectItem value="empty" disabled>
                            {t('patientDetail.createAppointmentDialog.noTreatmentPlans')}
                          </SelectItem>
                        ) : (
                          <SelectItem value="select-patient" disabled>
                            {t('patientDetail.createAppointmentDialog.patientPlaceholder')}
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
              <FormField
                control={createAppointmentDialog.form.control}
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
                control={createAppointmentDialog.form.control}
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
                  onClick={() => createAppointmentDialog.setIsDateTimePickerOpen(true)}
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
                    onClick={() => createAppointmentDialog.setIsDateTimePickerOpen(true)}
                    className="text-xs flex justify-start items-start font-semibold text-primary ms-2 -mt-1 cursor-pointer"
                  >
                    {i18n.language === 'ar' ? 'لمدة' : 'Duration:'}{' '}
                    {durationDisplay}
                  </button>
                )}
                <DateTimePicker
                  open={createAppointmentDialog.isDateTimePickerOpen}
                  onOpenChange={createAppointmentDialog.setIsDateTimePickerOpen}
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
