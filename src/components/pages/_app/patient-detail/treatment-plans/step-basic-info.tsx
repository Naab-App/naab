import { useTranslation } from 'react-i18next';

import { VisitsSummary } from './visits-summary';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { DialogStackNext } from '@/components/vendor/kibo-ui/dialog-stack';
import { useBreakpoint } from '@/hooks/common';
import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import { cn } from '@/utils/common';

interface PatientOption {
  id: string;
  firstName: string;
  lastName: string;
  customId?: string | null;
  photoUrl?: string | null;
}

interface StepBasicInfoProps {
  form: UseAddTreatmentPlanDialogHook['form'];
  visitsConfirmed: boolean;
  isSubmitting: boolean;
  branches: Array<{ id: string; name: string }>;
  isBranchesLoading: boolean;
  hasVisitsError: boolean;
  onSetupMultipleVisits: () => void;
  onEditVisits: () => void;
  onRemoveVisits: () => void;
  showPatientSelect?: boolean;
  patients?: PatientOption[];
  isPatientsLoading?: boolean;
  showCreateInvoice?: boolean;
}

export function StepBasicInfo(props: StepBasicInfoProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const description = props.form.watch('description') ?? '';
  const charCount = description?.length;
  const visits = props.form.watch('visits');

  return (
    <div className="flex flex-col gap-5 px-6 py-4">
      {props.showPatientSelect && (
        <FormField
          control={props.form.control}
          name="patientId"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>
                {t('patientDetail.treatmentPlanDialog.patientLabel')}
              </FormLabel>
              <Select
                value={field.value ?? ''}
                onValueChange={field.onChange}
                disabled={props.isSubmitting}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={t(
                        'patientDetail.treatmentPlanDialog.patientPlaceholder'
                      )}
                    />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {props.patients?.length ? (
                    props.patients.map((patient) => {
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
                  ) : props.isPatientsLoading ? (
                    <SelectItem value="loading" disabled>
                      {t('commandPalette.loading')}
                    </SelectItem>
                  ) : (
                    <SelectItem value="empty" disabled>
                      {t('commandPalette.empty')}
                    </SelectItem>
                  )}
                  {props.isPatientsLoading && props.patients?.length ? (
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
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel required>
              {t('patientDetail.treatmentPlanDialog.treatmentName')}
            </FormLabel>
            <FormControl>
              <Input
                autoFocus={shouldAutoFocus && !props.showPatientSelect}
                placeholder={t(
                  'patientDetail.treatmentPlanDialog.treatmentNamePlaceholder'
                )}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        name="description"
        render={({ field }) => (
          <FormItem>
            <div className="flex items-center justify-between">
              <FormLabel>
                {t('patientDetail.treatmentPlanDialog.treatmentDescription')}
              </FormLabel>
              <span className="text-xs text-text-tertiary">
                {charCount}/200
              </span>
            </div>
            <FormControl>
              <Textarea
                placeholder={t(
                  'patientDetail.treatmentPlanDialog.treatmentDescriptionPlaceholder'
                )}
                className="min-h-20 resize-none"
                maxLength={200}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        name="branchId"
        render={({ field }) => (
          <FormItem>
            <FormLabel required>
              {t('patientDetail.treatmentPlanDialog.branchLabel')}
            </FormLabel>
            <Select
              value={field.value ?? ''}
              onValueChange={field.onChange}
              disabled={props.isSubmitting}
            >
              <FormControl>
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={t(
                      'patientDetail.treatmentPlanDialog.branchPlaceholder'
                    )}
                  />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {props.branches.length ? (
                  props.branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                    </SelectItem>
                  ))
                ) : props.isBranchesLoading ? (
                  <SelectItem value="loading" disabled>
                    {t('commandPalette.loading')}
                  </SelectItem>
                ) : (
                  <SelectItem value="empty" disabled>
                    {t('commandPalette.empty')}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      {props.visitsConfirmed && visits?.length > 0 ? (
        <VisitsSummary
          visits={visits}
          hasError={props.hasVisitsError}
          onEdit={props.onEditVisits}
          onRemove={props.onRemoveVisits}
        />
      ) : (
        <DialogStackNext asChild>
          <div
            className={cn(
              'border rounded-xl p-4 flex items-center justify-between cursor-pointer hover:bg-background-surface transition-colors',
              props.hasVisitsError ? 'border-error' : 'border-border-default'
            )}
            onClick={props.onSetupMultipleVisits}
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-text-primary">
                {t('patientDetail.treatmentPlanDialog.setMultipleVisits')}
              </span>
              <span className="text-xs text-text-secondary">
                {t(
                  'patientDetail.treatmentPlanDialog.setMultipleVisitsDescription'
                )}
              </span>
            </div>
            <Button
              type="button"
              variant={props.hasVisitsError ? 'destructive' : 'secondary'}
              size="xs"
              tabIndex={-1}
            >
              {t('patientDetail.treatmentPlanDialog.setup')}
            </Button>
          </div>
        </DialogStackNext>
      )}
      {props.showCreateInvoice && (
        <>
          <Separator />
          <FormField
            name="createInvoice"
            render={({ field }) => (
              <FormItem className="flex items-center gap-3">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormLabel className="mt-0! cursor-pointer">
                  {t('patientDetail.treatmentPlanDialog.createInvoice')}
                </FormLabel>
              </FormItem>
            )}
          />
        </>
      )}
    </div>
  );
}
