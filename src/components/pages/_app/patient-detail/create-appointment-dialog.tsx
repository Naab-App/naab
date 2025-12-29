import { CalendarPlus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Form } from '@/components/common/form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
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
import type { CreateAppointmentDialogHook } from '@/hooks/pages/_app/patient-detail/create-appointment-dialog';

interface CreateAppointmentDialogProps {
  createAppointmentDialog: CreateAppointmentDialogHook;
}

export function CreateAppointmentDialog(props: CreateAppointmentDialogProps) {
  const { t } = useTranslation();
  const isSaveDisabled =
    props.createAppointmentDialog.isSubmitting ||
    props.createAppointmentDialog.isPatientLoading ||
    !props.createAppointmentDialog.hasPatientSelected;

  return (
    <Dialog
      open={props.createAppointmentDialog.isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          props.createAppointmentDialog.closeDialog();
        }
      }}
    >
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden">
        <Form
          form={props.createAppointmentDialog.form}
          onSubmit={props.createAppointmentDialog.onSubmit}
          className="space-y-0"
        >
          <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-4 pb-3 bg-background-surface border-b border-border-subtle">
            <div className="rounded-xl bg-background-base p-2 border">
              <CalendarPlus size={24} weight="duotone" />
            </div>
            <DialogTitle>
              {props.createAppointmentDialog.isEditMode
                ? t('patientDetail.createAppointmentDialog.editTitle')
                : t('patientDetail.createAppointmentDialog.title')}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-5 px-6 py-6">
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
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('patientDetail.createAppointmentDialog.titleLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      autoFocus
                      placeholder={t(
                        'patientDetail.createAppointmentDialog.titlePlaceholder'
                      )}
                      disabled={props.createAppointmentDialog.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.createAppointmentDialog.form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('patientDetail.createAppointmentDialog.dateLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      preferredDir="ltr"
                      disabled={props.createAppointmentDialog.isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t(
                        'patientDetail.createAppointmentDialog.startTimeLabel'
                      )}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        preferredDir="ltr"
                        disabled={props.createAppointmentDialog.isSubmitting}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={props.createAppointmentDialog.form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t(
                        'patientDetail.createAppointmentDialog.endTimeLabel'
                      )}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="time"
                        preferredDir="ltr"
                        disabled={props.createAppointmentDialog.isSubmitting}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
          <DialogFooter className="px-6 py-5">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="min-w-18 flex-1"
                disabled={props.createAppointmentDialog.isSubmitting}
              >
                {t('patientDetail.createAppointmentDialog.cancelButton')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="primary"
              className="min-w-18 flex-1"
              disabled={isSaveDisabled}
              loading={props.createAppointmentDialog.isSubmitting}
            >
              {t('patientDetail.createAppointmentDialog.saveButton')}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
