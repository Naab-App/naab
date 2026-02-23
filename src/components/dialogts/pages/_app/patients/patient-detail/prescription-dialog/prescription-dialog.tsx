import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import type {
  CreatePrescriptionRequest,
  PrescriptionListFilters,
  PrescriptionListResponse,
  PrescriptionResponse
} from '@/api/prescriptions/types';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PencilSimpleIcon,
  PlusIcon,
  PrescriptionIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { MedicationCard } from './medication-card';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useMedicationSuggestions } from '@/hooks/common/use-medication-suggestions';
import { handleApiError } from '@/utils/common/handle-api-error';

const medicationSchema = z.object({
  id: z.string().optional(),
  drugName: z.string().min(1),
  dosage: z.string().nullable().optional(),
  route: z.string().nullable().optional(),
  frequency: z.string().nullable().optional(),
  duration: z.string().nullable().optional(),
  specialInstructions: z.string().nullable().optional(),
  sortOrder: z.number().optional()
});

const prescriptionFormSchema = z.object({
  clinicalDiagnosis: z.string().nullable().optional(),
  medications: z.array(medicationSchema).min(1)
});

export type PrescriptionFormValues = z.infer<typeof prescriptionFormSchema>;

const EMPTY_MEDICATION: PrescriptionFormValues['medications'][0] = {
  drugName: '',
  dosage: '',
  route: '',
  frequency: '',
  duration: '',
  specialInstructions: ''
};

interface PrescriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  prescription: PrescriptionResponse | null;
  onSuccess: () => void;
}

function buildOptimisticPrescription(options: {
  existingPrescription: PrescriptionResponse | null;
  patientId: string;
  clinicalDiagnosis: string | null;
  medications: CreatePrescriptionRequest['medications'];
}): PrescriptionResponse {
  const now = new Date().toISOString();
  const existing = options.existingPrescription;
  const prescriptionId =
    existing?.id ??
    `temp-prescription-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

  return {
    id: prescriptionId,
    patientId: existing?.patientId ?? options.patientId,
    dentistId: existing?.dentistId ?? 'optimistic-dentist',
    organizationId: existing?.organizationId ?? 'optimistic-organization',
    clinicalDiagnosis: options.clinicalDiagnosis,
    status: existing?.status ?? 'active',
    notes: existing?.notes ?? null,
    dentistName: existing?.dentistName ?? null,
    medications: options.medications.map((med, index) => ({
      id: med.id ?? `temp-medication-${prescriptionId}-${index}`,
      medicineId: prescriptionId,
      prescriptionId,
      drugName: med.drugName,
      dosage: med.dosage ?? null,
      route: med.route ?? null,
      frequency: med.frequency ?? null,
      duration: med.duration ?? null,
      specialInstructions: med.specialInstructions ?? null,
      sortOrder: med.sortOrder ?? index,
      createdAt: now,
      updatedAt: now
    })),
    medicationCount: options.medications.length,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };
}

export function PrescriptionDialog(props: PrescriptionDialogProps) {
  const { t } = useTranslation();
  const isEditMode = !!props.prescription;
  const medicationSuggestions = useMedicationSuggestions();
  const queryClient = useQueryClient();

  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set([0]));

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionFormSchema),
    defaultValues: {
      clinicalDiagnosis: '',
      medications: [{ ...EMPTY_MEDICATION }]
    }
  });

  const { fields, append, remove, swap } = useFieldArray({
    control: form.control,
    name: 'medications'
  });

  useEffect(() => {
    if (!props.open) return;

    if (props.prescription) {
      form.reset({
        clinicalDiagnosis: props.prescription.clinicalDiagnosis ?? '',
        medications: props.prescription.medications.map((med) => ({
          id: med.id,
          drugName: med.drugName,
          dosage: med.dosage ?? '',
          route: med.route ?? '',
          frequency: med.frequency ?? '',
          duration: med.duration ?? '',
          specialInstructions: med.specialInstructions ?? ''
        }))
      });
      setExpandedCards(new Set());
    } else {
      form.reset({
        clinicalDiagnosis: '',
        medications: [{ ...EMPTY_MEDICATION }]
      });
      setExpandedCards(new Set([0]));
    }
  }, [props.open, props.prescription, form]);

  const createMutation = api.prescriptions.hooks.useCreatePrescription();
  const updateMutation = api.prescriptions.hooks.useUpdatePrescription();

  const handleSubmit = form.handleSubmit((values) => {
    const medications: CreatePrescriptionRequest['medications'] =
      values.medications.map((med, idx) => ({
        ...med,
        drugName: med.drugName.trim(),
        dosage: med.dosage?.trim() || null,
        route: med.route?.trim() || null,
        frequency: med.frequency?.trim() || null,
        duration: med.duration?.trim() || null,
        specialInstructions: med.specialInstructions?.trim() || null,
        sortOrder: idx
      }));

    const clinicalDiagnosis = values.clinicalDiagnosis?.trim() || null;
    const optimisticPrescription = buildOptimisticPrescription({
      existingPrescription: props.prescription,
      patientId: props.patientId,
      clinicalDiagnosis,
      medications
    });

    const previousListSnapshots =
      queryClient.getQueriesData<PrescriptionListResponse>({
        queryKey: api.prescriptions.keys.lists()
      });

    const detailKey = props.prescription
      ? api.prescriptions.keys.detail(props.prescription.id)
      : null;
    const previousDetailSnapshot = detailKey
      ? queryClient.getQueryData<PrescriptionResponse>(detailKey)
      : undefined;

    for (const [queryKey, listData] of previousListSnapshots) {
      if (!listData) continue;

      const filters = (Array.isArray(queryKey) ? queryKey[2] : undefined) as
        | PrescriptionListFilters
        | undefined;
      if (filters?.patientId && filters.patientId !== props.patientId) continue;

      if (isEditMode) {
        if (
          !listData.data.some((item) => item.id === optimisticPrescription.id)
        ) {
          continue;
        }

        queryClient.setQueryData<PrescriptionListResponse>(queryKey, {
          ...listData,
          data: listData.data.map((item) =>
            item.id === optimisticPrescription.id
              ? optimisticPrescription
              : item
          )
        });
        continue;
      }

      const nextData = [optimisticPrescription, ...listData.data];
      const nextTotal = listData.meta.total + 1;
      const limit = listData.meta.limit || nextData.length || 1;

      queryClient.setQueryData<PrescriptionListResponse>(queryKey, {
        ...listData,
        data: nextData.slice(0, limit),
        meta: {
          ...listData.meta,
          total: nextTotal,
          totalPages: Math.max(1, Math.ceil(nextTotal / limit)),
          hasNextPage: nextTotal > listData.meta.page * limit
        }
      });
    }

    if (detailKey) {
      queryClient.setQueryData<PrescriptionResponse>(
        detailKey,
        optimisticPrescription
      );
    }

    const rollbackOptimisticUpdate = () => {
      for (const [queryKey, listData] of previousListSnapshots) {
        if (!listData) continue;
        queryClient.setQueryData(queryKey, listData);
      }

      if (!detailKey) return;

      if (!previousDetailSnapshot) {
        queryClient.removeQueries({ queryKey: detailKey, exact: true });

        return;
      }

      queryClient.setQueryData(detailKey, previousDetailSnapshot);
    };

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
            rollbackOptimisticUpdate();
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
            rollbackOptimisticUpdate();
            handleApiError(error);
          }
        }
      );
    }
  });

  const toggleExpand = useCallback((index: number) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }

      return next;
    });
  }, []);

  const handleAddMedication = useCallback(() => {
    const newIndex = fields.length;
    append({ ...EMPTY_MEDICATION });
    setExpandedCards((prev) => new Set([...prev, newIndex]));
  }, [append, fields.length]);

  const handleRemove = useCallback(
    (index: number) => {
      remove(index);
      setExpandedCards((prev) => {
        const next = new Set<number>();
        for (const i of prev) {
          if (i < index) next.add(i);
          else if (i > index) next.add(i - 1);
        }

        return next;
      });
    },
    [remove]
  );

  const handleMoveUp = useCallback(
    (index: number) => {
      if (index <= 0) return;
      swap(index, index - 1);
      setExpandedCards((prev) => {
        const next = new Set<number>();
        for (const i of prev) {
          if (i === index) next.add(index - 1);
          else if (i === index - 1) next.add(index);
          else next.add(i);
        }

        return next;
      });
    },
    [swap]
  );

  const handleMoveDown = useCallback(
    (index: number) => {
      if (index >= fields.length - 1) return;
      swap(index, index + 1);
      setExpandedCards((prev) => {
        const next = new Set<number>();
        for (const i of prev) {
          if (i === index) next.add(index + 1);
          else if (i === index + 1) next.add(index);
          else next.add(i);
        }

        return next;
      });
    },
    [swap, fields.length]
  );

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
        className="flex flex-col gap-y-5"
      >
        <div className="px-6">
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
        </div>
        <div className="px-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-text-primary">
              {t('patientDetail.prescriptions.dialog.medications')}
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddMedication}
              className="gap-1.5 text-brand-primary border-brand-primary/30 hover:bg-brand-primary/5"
            >
              <PlusIcon size={16} weight="bold" />
              {t('patientDetail.prescriptions.dialog.addMedication')}
            </Button>
          </div>
          <div className="space-y-3">
            {fields.map((field, index) => (
              <MedicationCard
                key={field.id}
                index={index}
                totalCount={fields.length}
                isExpanded={expandedCards.has(index)}
                onToggleExpand={() => toggleExpand(index)}
                onRemove={() => handleRemove(index)}
                onMoveUp={() => handleMoveUp(index)}
                onMoveDown={() => handleMoveDown(index)}
                form={form}
                medicationSuggestions={medicationSuggestions.suggestions}
              />
            ))}
          </div>
          {form.formState.errors.medications?.root && (
            <p className="text-sm text-destructive mt-2">
              {t(
                'patientDetail.prescriptions.dialog.validation.atLeastOneMedication'
              )}
            </p>
          )}
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton layout="dialogAction">
            {t('patientDetail.prescriptions.dialog.cancel')}
          </DialogCancelButton>
          <Button type="submit" variant="primary" layout="dialogAction">
            {t('patientDetail.prescriptions.dialog.save')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
