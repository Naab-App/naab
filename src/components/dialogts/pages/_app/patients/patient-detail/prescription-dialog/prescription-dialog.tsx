import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/app-data';
import type {
  CreatePrescriptionRequest,
  PrescriptionResponse
} from '@/lib/domain-types/prescriptions';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CaretDownIcon,
  CheckIcon,
  PencilSimpleIcon,
  PrescriptionIcon
} from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Form } from '@/components/common/form-wrapper';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { useMedicationSuggestions } from '@/hooks/common/medication-suggestions';
import { cn } from '@/utils/common/cn';
import { setLocalizedFormError } from '@/utils/common/form-errors';
import { handleApiError } from '@/utils/common/handle-api-error';

const prescriptionFormSchema = z.object({
  clinicalDiagnosis: z.string().nullable().optional(),
  drugNames: z.array(z.string())
});

export type PrescriptionFormValues = z.infer<typeof prescriptionFormSchema>;

interface PrescriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  prescription: PrescriptionResponse | null;
  onSuccess: () => void;
}

export function PrescriptionDialog(props: PrescriptionDialogProps) {
  const { t } = useTranslation();
  const isEditMode = !!props.prescription;
  const medicationSuggestions = useMedicationSuggestions();
  const [isMedicationsPopoverOpen, setIsMedicationsPopoverOpen] =
    useState(false);
  const medicationOptionNames = useMemo(() => {
    const optionSet = new Set<string>();

    for (const suggestion of medicationSuggestions.suggestions) {
      optionSet.add(suggestion.drugName);
    }

    if (props.prescription) {
      for (const medication of props.prescription.medications) {
        optionSet.add(medication.drugName);
      }
    }

    return Array.from(optionSet).sort((a, b) => a.localeCompare(b));
  }, [medicationSuggestions.suggestions, props.prescription]);

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionFormSchema),
    defaultValues: {
      clinicalDiagnosis: '',
      drugNames: []
    }
  });

  useEffect(() => {
    if (!props.open) return;

    if (props.prescription) {
      const selectedMedications = [...props.prescription.medications]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((medication) => medication.drugName);

      form.reset({
        clinicalDiagnosis: props.prescription.clinicalDiagnosis ?? '',
        drugNames: selectedMedications
      });
    } else {
      form.reset({
        clinicalDiagnosis: '',
        drugNames: []
      });
    }
  }, [props.open, props.prescription, form]);

  const createMutation = api.prescriptions.hooks.useCreatePrescription();
  const updateMutation = api.prescriptions.hooks.useUpdatePrescription();

  const handleSubmit = form.handleSubmit((values) => {
    if (values.drugNames.length === 0) {
      setLocalizedFormError(form, 'drugNames', {
        type: 'manual',
        message: t(
          'patientDetail.prescriptions.dialog.validation.atLeastOneMedication'
        ),
        i18nKey:
          'patientDetail.prescriptions.dialog.validation.atLeastOneMedication'
      });

      return;
    }

    const suggestionMap = new Map(
      medicationSuggestions.suggestions.map((suggestion) => [
        suggestion.drugName.trim().toLowerCase(),
        suggestion
      ])
    );
    const existingMedicationMap = new Map(
      (props.prescription?.medications ?? []).map((medication) => [
        medication.drugName.trim().toLowerCase(),
        medication
      ])
    );

    const medications: CreatePrescriptionRequest['medications'] =
      values.drugNames.map((drugName, index) => {
        const normalizedDrugName = drugName.trim().toLowerCase();
        const suggestion = suggestionMap.get(normalizedDrugName);
        const existingMedication =
          existingMedicationMap.get(normalizedDrugName);

        if (suggestion) {
          return {
            drugName: suggestion.drugName.trim(),
            dosage: suggestion.dosage ?? null,
            route: suggestion.route ?? null,
            frequency: suggestion.frequency ?? null,
            duration: suggestion.duration ?? null,
            specialInstructions: suggestion.specialInstructions ?? null,
            sortOrder: index
          };
        }

        return {
          drugName: drugName.trim(),
          dosage: existingMedication?.dosage ?? null,
          route: existingMedication?.route ?? null,
          frequency: existingMedication?.frequency ?? null,
          duration: existingMedication?.duration ?? null,
          specialInstructions: existingMedication?.specialInstructions ?? null,
          sortOrder: index
        };
      });

    const clinicalDiagnosis = values.clinicalDiagnosis?.trim() || null;

    props.onSuccess();

    if (isEditMode && props.prescription) {
      updateMutation.mutate(
        {
          prescriptionId: props.prescription.id,
          body: {
            clinicalDiagnosis,
            medications
          }
        },
        {
          onError: (error) => {
            handleApiError(error);
          }
        }
      );
    } else {
      createMutation.mutate(
        {
          patientId: props.patientId,
          clinicalDiagnosis,
          medications
        },
        {
          onError: (error) => {
            handleApiError(error);
          }
        }
      );
    }
  });

  const title = isEditMode
    ? t('patientDetail.prescriptions.dialog.editTitle')
    : t('patientDetail.prescriptions.dialog.createTitle');

  const icon = isEditMode ? PencilSimpleIcon : PrescriptionIcon;

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={title}
      icon={icon}
      hideFooter
      maxWidth="md:max-w-[570px]"
      bodyClassName="hide-scrollbar"
    >
      <Form
        form={form}
        onSubmit={handleSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={form.control}
            name="clinicalDiagnosis"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patientDetail.prescriptions.dialog.clinicalDiagnosis')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t(
                      'patientDetail.prescriptions.dialog.clinicalDiagnosisPlaceholder'
                    )}
                    rows={3}
                    className="resize-none"
                    {...field}
                    value={field.value ?? ''}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="drugNames"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('patientDetail.prescriptions.dialog.medications')}
                </FormLabel>
                <FormControl>
                  <Popover
                    open={isMedicationsPopoverOpen}
                    onOpenChange={setIsMedicationsPopoverOpen}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className={cn(
                          'flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-border-default bg-background-base px-3 py-2 text-sm text-start transition-colors',
                          'hover:border-border-dark focus-visible:outline-none focus-visible:ring-0.4',
                          medicationSuggestions.isLoading ||
                            medicationOptionNames.length === 0
                            ? 'cursor-not-allowed opacity-50'
                            : 'cursor-pointer'
                        )}
                        disabled={
                          medicationSuggestions.isLoading ||
                          medicationOptionNames.length === 0
                        }
                      >
                        {field.value.length > 0 ? (
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                            {field.value.map((drugName) => (
                              <Badge
                                key={drugName}
                                variant="secondary"
                                className="gap-1 pe-1.5 select-none"
                              >
                                {drugName}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-text-tertiary">
                            {t(
                              'patientDetail.prescriptions.dialog.drugNamePlaceholder'
                            )}
                          </span>
                        )}
                        <CaretDownIcon
                          size={14}
                          weight="bold"
                          className={cn(
                            'shrink-0 text-text-tertiary transition-transform',
                            isMedicationsPopoverOpen && 'rotate-180'
                          )}
                        />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="flex max-h-(--radix-popover-content-available-height) w-72 flex-col overflow-hidden p-1.5"
                      align="start"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div
                        onWheel={(event) => event.stopPropagation()}
                        className="max-h-60 min-h-0 flex-1 overflow-x-hidden overflow-y-auto flex flex-col gap-0.5"
                      >
                        {medicationOptionNames.length === 0 ? (
                          <p className="px-2 py-3 text-sm text-text-secondary text-center">
                            {t('medicinesPage.drugCombobox.noResults')}
                          </p>
                        ) : (
                          medicationOptionNames.map((optionName) => (
                            <button
                              key={optionName}
                              type="button"
                              className={cn(
                                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                                'hover:bg-background-surface',
                                field.value.includes(optionName) &&
                                  'bg-primary/5'
                              )}
                              onClick={() => {
                                const nextValue = field.value.includes(
                                  optionName
                                )
                                  ? field.value.filter(
                                      (selectedName) =>
                                        selectedName !== optionName
                                    )
                                  : [...field.value, optionName];

                                field.onChange(nextValue);
                                if (nextValue.length > 0) {
                                  form.clearErrors('drugNames');
                                }
                              }}
                            >
                              <TruncateText className="min-w-0 flex-1 text-text-primary">
                                {optionName}
                              </TruncateText>
                              {field.value.includes(optionName) && (
                                <CheckIcon
                                  size={16}
                                  weight="bold"
                                  className="ms-auto shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <DialogCancelButton layout="grow">
            {t('patientDetail.prescriptions.dialog.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="grow"
            disabled={
              medicationSuggestions.isLoading ||
              medicationOptionNames.length === 0
            }
          >
            {isEditMode ? t('common.saveChanges') : t('common.create')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
