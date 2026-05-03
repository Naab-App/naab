import { useEffect, useMemo } from 'react';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import type {
  CreatePrescriptionRequest,
  PrescriptionResponse
} from '@/lib/convex/data/prescriptions';
import { hooks as prescriptionsHooks } from '@/lib/convex/data/prescriptions';
import { handleAppError } from '@/lib/errors';
import {
  type PrescriptionFormValues,
  createPrescriptionFormSchema
} from '@/schemas/pages/_app/patient-detail/prescription-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PencilSimpleIcon,
  PrescriptionIcon,
  XIcon
} from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TagCombobox } from '@/components/common/tag-combobox';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { badgeVariants } from '@/components/ui/badge';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/utils/common/cn';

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
  const medicationSuggestions = medicinesApi.useGetMedicationSuggestions();
  const medicationOptions = useMemo(() => {
    const optionSet = new Set<string>();

    for (const suggestion of medicationSuggestions.suggestions) {
      optionSet.add(suggestion.drugName);
    }

    if (props.prescription) {
      for (const medication of props.prescription.medications) {
        optionSet.add(medication.drugName);
      }
    }

    return Array.from(optionSet)
      .sort((a, b) => a.localeCompare(b))
      .map((drugName) => ({
        id: drugName,
        name: drugName
      }));
  }, [medicationSuggestions.suggestions, props.prescription]);

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(createPrescriptionFormSchema(t)),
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

  const createMutation = prescriptionsHooks.useCreatePrescription();
  const updateMutation = prescriptionsHooks.useUpdatePrescription();

  const handleSubmit = form.handleSubmit((values) => {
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
            dosage: suggestion.dosage ?? undefined,
            route: suggestion.route ?? undefined,
            frequency: suggestion.frequency ?? undefined,
            duration: suggestion.duration ?? undefined,
            specialInstructions: suggestion.specialInstructions ?? undefined,
            sortOrder: index
          };
        }

        return {
          drugName: drugName.trim(),
          dosage: existingMedication?.dosage ?? undefined,
          route: existingMedication?.route ?? undefined,
          frequency: existingMedication?.frequency ?? undefined,
          duration: existingMedication?.duration ?? undefined,
          specialInstructions:
            existingMedication?.specialInstructions ?? undefined,
          sortOrder: index
        };
      });

    const clinicalDiagnosis = values.clinicalDiagnosis?.trim() || undefined;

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
            handleAppError(error);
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
            handleAppError(error);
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
      maxWidth="md:max-w-[570px]"
      bodyClassName="hide-scrollbar"
      cancelLabel={t('patientDetail.prescriptions.dialog.cancel')}
      confirmLabel={isEditMode ? t('common.saveChanges') : t('common.create')}
      confirmType="submit"
      isLoading={form.formState.isSubmitting}
      confirmDisabled={
        medicationSuggestions.isLoading ||
        medicationOptions.length === 0 ||
        form.formState.isSubmitting
      }
    >
      <DialogWrapperForm form={form} onSubmit={handleSubmit}>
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
                  <TagCombobox
                    items={medicationOptions}
                    selectedIds={field.value}
                    onSelectedIdsChange={(nextValue) => {
                      const resolvedValue =
                        typeof nextValue === 'function'
                          ? nextValue(field.value)
                          : nextValue;

                      field.onChange(resolvedValue);
                      if (resolvedValue.length > 0) {
                        form.clearErrors('drugNames');
                      }
                    }}
                    getItemId={(medication) => medication.id}
                    placeholder={t(
                      'patientDetail.prescriptions.dialog.drugNamePlaceholder'
                    )}
                    emptyLabel={t('medicinesPage.drugCombobox.noResults')}
                    noMatchLabel={t(
                      'common.dataTable.criteriaEmptyDescription'
                    )}
                    disabled={
                      medicationSuggestions.isLoading ||
                      medicationOptions.length === 0
                    }
                    renderTag={(medication, ctx) => (
                      <button
                        type="button"
                        disabled={medicationSuggestions.isLoading}
                        className={cn(
                          badgeVariants({ variant: 'secondary' }),
                          'max-w-full min-w-0 shrink cursor-pointer gap-1',
                          'transition-colors duration-150',
                          'hover:bg-secondary-active active:bg-[color-mix(in_oklab,var(--secondary-active),black_5%)]',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-1',
                          medicationSuggestions.isLoading &&
                            'pointer-events-none opacity-50'
                        )}
                        onClick={(event) => {
                          event.stopPropagation();
                          ctx.onRemove();
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                      >
                        <TruncateText
                          as="span"
                          className="min-w-0 max-w-[120px] sm:max-w-[180px]"
                        >
                          {medication.name}
                        </TruncateText>
                        <XIcon className="size-3 shrink-0 opacity-90" />
                      </button>
                    )}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
