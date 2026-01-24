import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { addMinutes } from 'date-fns';
import { useFieldArray, useForm, type Resolver } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { branches as branchesApi } from '@/api/branches';
import { refetchNotifications } from '@/api/notifications';
import type { InvoiceProcedure } from '@/api/invoices/types';
import type {
  TreatmentPlanResponse,
  TreatmentPlanListResponse
} from '@/api/treatment-plans/types';
import type { PatientResponse } from '@/api/patients/types';
import { usePermissions } from '@/hooks/common';
import { authClient } from '@/lib/auth-client';
import {
  type AddTreatmentPlanFormSchema,
  type Visit,
  type VisitDurationOption,
  createAddTreatmentPlanFormSchema,
  createEmptyVisit
} from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';

export type UseTreatmentPlanHook = ReturnType<typeof useTreatmentPlan>;

interface UseTreatmentPlanProps {
  patientId: string;
  treatmentPlanId: string;
  patientData: PatientResponse;
  treatmentPlanData: TreatmentPlanResponse | null;
  isNewPlan: boolean;
  addVisit?: boolean;
}

type ProcedureItem = NonNullable<TreatmentPlanResponse['procedures']>[number];

function extractToothNumbersFromTeethData(
  teethData: Visit['teethData']
): string | null {
  const toothNumbers = Object.values(teethData)
    .map((tooth) => tooth.toothNumber)
    .sort((a, b) => a - b);
  return toothNumbers.length > 0 ? toothNumbers.join(', ') : null;
}

function extractNotesFromTeethData(
  teethData: Visit['teethData']
): string | null {
  const notes = Object.values(teethData)
    .filter((tooth) => tooth.comment && tooth.comment.trim().length > 0)
    .map((tooth) => `Tooth ${tooth.toothNumber}: ${tooth.comment}`)
    .join('; ');
  return notes.length > 0 ? notes : null;
}

function serializeTeethData(teethData: Visit['teethData']): string {
  const normalized = Object.values(teethData)
    .map((tooth) => ({
      toothNumber: tooth.toothNumber,
      status: tooth.status,
      comment: tooth.comment ?? ''
    }))
    .sort((a, b) => a.toothNumber - b.toothNumber);
  return JSON.stringify(normalized);
}

function mapVisitsToProcedures(
  visits: Visit[],
  defaultDentistId: string
): {
  name: string;
  description: string | null;
  stepOrder: number;
  status: 'pending';
  cost: number;
  dentistId: string | null;
  toothNumber: string | null;
  teethData: Visit['teethData'];
  notes: string | null;
  scheduledAt: string | null;
}[] {
  return visits
    .filter((visit) => visit.name.trim() !== '')
    .map((visit, index) => ({
      name: visit.name,
      description: visit.description || null,
      stepOrder: index + 1,
      status: 'pending' as const,
      cost: visit.price ?? 0,
      dentistId: visit.dentistId || defaultDentistId || null,
      toothNumber: extractToothNumbersFromTeethData(visit.teethData),
      teethData: visit.teethData,
      notes: extractNotesFromTeethData(visit.teethData),
      scheduledAt: visit.scheduledDateTime
        ? visit.scheduledDateTime.toISOString()
        : null
    }));
}

function durationToMinutes(duration: VisitDurationOption): number {
  const map: Record<VisitDurationOption, number> = {
    '15m': 15,
    '30m': 30,
    '45m': 45,
    '1h': 60,
    '2h': 120
  };
  return map[duration];
}

function parseToothNotesToMap(
  notes: string | null | undefined
): Record<number, string> {
  if (!notes) return {};
  const commentMap: Record<number, string> = {};
  const entries = notes.split(';').map((s) => s.trim());
  for (const entry of entries) {
    const match = entry.match(/^Tooth (\d+): (.+)$/);
    if (match) {
      const toothNum = parseInt(match[1], 10);
      commentMap[toothNum] = match[2];
    }
  }
  return commentMap;
}

function buildTeethDataFromProcedure(proc: ProcedureItem): Visit['teethData'] {
  const teethData: Visit['teethData'] = {};
  if (proc.teethData && Object.keys(proc.teethData).length > 0) {
    Object.entries(proc.teethData).forEach(([key, tooth]) => {
      teethData[key] = {
        toothNumber: tooth.toothNumber,
        status: tooth.status,
        comment: tooth.comment ?? undefined
      };
    });
    return teethData;
  }
  const toothNumbers = proc.toothNumber
    ? proc.toothNumber
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !isNaN(n))
    : [];
  const commentsMap = parseToothNotesToMap(proc.notes);
  for (const toothNum of toothNumbers) {
    teethData[String(toothNum)] = {
      toothNumber: toothNum,
      status: 'warning',
      comment: commentsMap[toothNum]
    };
  }
  return teethData;
}

function mapProceduresToVisits(procedures: ProcedureItem[]): Visit[] {
  return procedures
    .sort((a, b) => a.stepOrder - b.stepOrder)
    .map((proc) => {
      const teethData = buildTeethDataFromProcedure(proc);
      let scheduledDateTime: Date | undefined;
      if (proc.scheduledAt) {
        scheduledDateTime =
          proc.scheduledAt instanceof Date
            ? proc.scheduledAt
            : new Date(proc.scheduledAt);
      }
      return {
        id: proc.id,
        name: proc.name,
        description: proc.description ?? undefined,
        duration: '30m' as const,
        scheduledDateTime,
        price: proc.cost,
        dentistId: proc.dentistId ?? undefined,
        intervalValue: 1,
        intervalUnit: 'day' as const,
        teethData
      };
    });
}

interface ProcedureChange {
  added: {
    name: string;
    description: string | null;
    stepOrder: number;
    cost: number;
    dentistId: string | null;
    toothNumber: string | null;
    teethData: Visit['teethData'];
    notes: string | null;
    scheduledAt: string | null;
  }[];
  updated: {
    id: string;
    name: string;
    description: string | null;
    stepOrder: number;
    cost: number;
    dentistId: string | null;
    toothNumber: string | null;
    teethData: Visit['teethData'];
    notes: string | null;
    scheduledAt: string | null;
  }[];
  deleted: string[];
}

function diffProcedures(
  originalProcedures: ProcedureItem[],
  newVisits: Visit[],
  defaultDentistId: string
): ProcedureChange {
  const originalMap = new Map(originalProcedures.map((p) => [p.id, p]));
  const validNewVisits = newVisits.filter((v) => v.name.trim() !== '');
  const added: ProcedureChange['added'] = [];
  const updated: ProcedureChange['updated'] = [];
  const seenIds = new Set<string>();
  validNewVisits.forEach((visit, index) => {
    const stepOrder = index + 1;
    const cost = visit.price ?? 0;
    const description = visit.description || null;
    const dentistId = visit.dentistId || defaultDentistId || null;
    const toothNumber = extractToothNumbersFromTeethData(visit.teethData);
    const teethData = visit.teethData;
    const teethDataSnapshot = serializeTeethData(teethData);
    const notes = extractNotesFromTeethData(visit.teethData);
    const scheduledAt = visit.scheduledDateTime
      ? visit.scheduledDateTime.toISOString()
      : null;
    if (visit.id && originalMap.has(visit.id)) {
      seenIds.add(visit.id);
      const original = originalMap.get(visit.id)!;
      const originalTeethData = buildTeethDataFromProcedure(original);
      const originalTeethDataSnapshot = serializeTeethData(originalTeethData);
      const originalScheduledAt =
        original.scheduledAt instanceof Date
          ? original.scheduledAt.toISOString()
          : (original.scheduledAt ?? null);
      const hasChanges =
        original.name !== visit.name ||
        original.description !== description ||
        original.stepOrder !== stepOrder ||
        original.cost !== cost ||
        original.dentistId !== dentistId ||
        original.toothNumber !== toothNumber ||
        originalTeethDataSnapshot !== teethDataSnapshot ||
        original.notes !== notes ||
        originalScheduledAt !== scheduledAt;
      if (hasChanges) {
        updated.push({
          id: visit.id,
          name: visit.name,
          description,
          stepOrder,
          cost,
          dentistId,
          toothNumber,
          teethData,
          notes,
          scheduledAt
        });
      }
    } else {
      added.push({
        name: visit.name,
        description,
        stepOrder,
        cost,
        dentistId,
        toothNumber,
        teethData,
        notes,
        scheduledAt
      });
    }
  });
  const deleted = originalProcedures
    .filter((p) => !seenIds.has(p.id))
    .map((p) => p.id);
  return { added, updated, deleted };
}

export function useTreatmentPlan(props: UseTreatmentPlanProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionQuery = authClient.useSession();
  const currentUserId = sessionQuery.data?.user?.id;
  const isEditMode = !props.isNewPlan;
  const [expandedVisitIndex, setExpandedVisitIndex] = useState<number | null>(
    null
  );
  const [shouldScrollToNewVisit, setShouldScrollToNewVisit] = useState(false);
  const hasAutoAddedVisitRef = useRef(false);

  const formSchema = useMemo(() => createAddTreatmentPlanFormSchema(t), [t]);

  const form = useForm<AddTreatmentPlanFormSchema>({
    defaultValues: {
      patientId: props.patientId,
      name: props.treatmentPlanData?.title ?? '',
      description: props.treatmentPlanData?.description ?? '',
      branchId: '',
      hasMultipleVisits: true,
      visits: [],
      duration: undefined,
      createInvoice: true
    },
    resolver: zodResolver(
      formSchema
    ) as unknown as Resolver<AddTreatmentPlanFormSchema>,
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  // Dentists query
  const dentistsSummaryQuery = api.dentists.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: true }
  );
  const dentistOptions = useMemo(() => {
    return dentistsSummaryQuery.data?.data ?? [];
  }, [dentistsSummaryQuery.data?.data]);

  // Branches query
  const branchesQuery = branchesApi.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: true }
  );
  const branchOptions = useMemo(() => {
    return branchesQuery.data?.data ?? [];
  }, [branchesQuery.data?.data]);

  // Default branch
  const defaultBranchId = useMemo(() => {
    const branches = branchOptions;
    if (branches.length === 0) return '';
    const mainBranch = branches.find((b) => b.isMain);
    return mainBranch?.id ?? branches[0]?.id ?? '';
  }, [branchOptions]);

  // Fallback dentist (current user if they're a dentist)
  const fallbackDentistId = useMemo(() => {
    if (!currentUserId) return null;
    return (
      dentistOptions.find((dentist) => dentist.userId === currentUserId)?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const resolvedDentistId = useMemo(() => {
    return fallbackDentistId || '';
  }, [fallbackDentistId]);

  // Set default branch
  useEffect(() => {
    if (defaultBranchId && !form.getValues('branchId')) {
      form.setValue('branchId', defaultBranchId);
    }
  }, [defaultBranchId, form]);

  const {
    fields: visits,
    append,
    remove,
    move,
    replace
  } = useFieldArray({
    control: form.control,
    name: 'visits'
  });

  // Procedures ref for edit mode
  const proceduresToUseRef = useRef<ProcedureItem[]>([]);
  useEffect(() => {
    proceduresToUseRef.current = props.treatmentPlanData?.procedures ?? [];
  }, [props.treatmentPlanData?.procedures]);

  // Initialize visits from treatment plan data (edit mode)
  useEffect(() => {
    if (
      isEditMode &&
      props.treatmentPlanData?.procedures &&
      visits.length === 0
    ) {
      const mappedVisits = mapProceduresToVisits(
        props.treatmentPlanData.procedures
      );
      if (mappedVisits.length > 0) {
        replace(mappedVisits);
        setExpandedVisitIndex(0);
      }
    }
  }, [isEditMode, props.treatmentPlanData?.procedures, visits.length, replace]);

  // Add empty visit for new plans
  useEffect(() => {
    if (props.isNewPlan && visits.length === 0) {
      append(createEmptyVisit(), { shouldFocus: false });
      setExpandedVisitIndex(0);
    }
  }, [props.isNewPlan, visits.length, append]);

  // Auto-add visit when coming from appointment dialog with addVisit=true
  useEffect(() => {
    if (
      props.addVisit &&
      isEditMode &&
      visits.length > 0 &&
      !hasAutoAddedVisitRef.current
    ) {
      hasAutoAddedVisitRef.current = true;
      const newIndex = visits.length;
      append(createEmptyVisit(), { shouldFocus: false });
      setExpandedVisitIndex(newIndex);
      setShouldScrollToNewVisit(true);
    }
  }, [props.addVisit, isEditMode, visits.length, append]);

  // Mutations
  const createTreatmentPlanMutation =
    api.treatmentPlans.useCreateTreatmentPlan();
  const updateTreatmentPlanMutation =
    api.treatmentPlans.useUpdateTreatmentPlan();
  const addProcedureMutation = api.treatmentPlans.useAddProcedure();
  const updateProcedureMutation = api.treatmentPlans.useUpdateProcedure();
  const deleteProcedureMutation = api.treatmentPlans.useDeleteProcedure();
  const createInvoiceMutation = api.invoices.useCreateInvoice();
  const createAppointmentMutation = api.appointments.useCreateAppointment();

  // Invoice check for edit mode
  const invoiceForTreatmentPlanQuery = api.invoices.useGetInvoices(
    { treatmentPlanId: props.treatmentPlanData?.id, limit: 1 },
    { enabled: isEditMode && !!props.treatmentPlanData?.id }
  );
  const hasExistingInvoice = useMemo(() => {
    const invoices = invoiceForTreatmentPlanQuery.data?.data ?? [];
    return invoices.some((inv) => inv.status !== 'cancelled');
  }, [invoiceForTreatmentPlanQuery.data]);
  const showCreateInvoice = !isEditMode || !hasExistingInvoice;

  // Actions
  const addVisit = useCallback(() => {
    const newIndex = visits.length;
    append(createEmptyVisit(), { shouldFocus: false });
    setExpandedVisitIndex(newIndex);
  }, [append, visits.length]);

  const removeVisit = useCallback(
    (index: number) => {
      remove(index);
      if (expandedVisitIndex === index) {
        setExpandedVisitIndex(null);
      } else if (expandedVisitIndex !== null && expandedVisitIndex > index) {
        setExpandedVisitIndex(expandedVisitIndex - 1);
      }
    },
    [remove, expandedVisitIndex]
  );

  const moveVisit = useCallback(
    (fromIndex: number, toIndex: number) => {
      move(fromIndex, toIndex);
      setExpandedVisitIndex(toIndex);
    },
    [move]
  );

  const toggleVisitExpanded = useCallback(
    (index: number) => {
      setExpandedVisitIndex((prev) => (prev === index ? null : index));
    },
    []
  );

  const goBack = useCallback(() => {
    navigate({
      to: '/patients/$patientId',
      params: { patientId: props.patientId },
      search: { tab: 'treatment-plans' }
    });
  }, [navigate, props.patientId]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!resolvedDentistId && dentistOptions.length > 0) {
      const firstDentist = dentistOptions[0];
      if (!firstDentist) {
        toast.error(t('treatmentPlanPage.validation.dentistRequired'));
        return;
      }
    }

    const dentistIdToUse = resolvedDentistId || dentistOptions[0]?.id || '';

    if (!dentistIdToUse) {
      toast.error(t('treatmentPlanPage.validation.dentistRequired'));
      return;
    }

    const procedures = mapVisitsToProcedures(values.visits, dentistIdToUse);

    try {
      if (isEditMode && props.treatmentPlanData) {
        const treatmentPlanId = props.treatmentPlanData.id;
        await updateTreatmentPlanMutation.mutateAsync({
          treatmentPlanId,
          body: {
            title: values.name,
            description: values.description || null
          }
        });

        const originalProcedures = proceduresToUseRef.current;
        const changes = diffProcedures(
          originalProcedures,
          values.visits,
          dentistIdToUse
        );

        const deletePromises = changes.deleted.map((procedureId) =>
          deleteProcedureMutation.mutateAsync({ treatmentPlanId, procedureId })
        );
        const updatePromises = changes.updated.map((proc) =>
          updateProcedureMutation.mutateAsync({
            treatmentPlanId,
            procedureId: proc.id,
            body: {
              name: proc.name,
              description: proc.description,
              stepOrder: proc.stepOrder,
              cost: proc.cost,
              dentistId: proc.dentistId,
              toothNumber: proc.toothNumber,
              teethData: proc.teethData,
              notes: proc.notes,
              scheduledAt: proc.scheduledAt
            }
          })
        );
        const addPromises = changes.added.map((proc) =>
          addProcedureMutation.mutateAsync({
            treatmentPlanId,
            body: {
              name: proc.name,
              description: proc.description,
              stepOrder: proc.stepOrder,
              cost: proc.cost,
              dentistId: proc.dentistId,
              toothNumber: proc.toothNumber,
              teethData: proc.teethData,
              notes: proc.notes,
              scheduledAt: proc.scheduledAt
            }
          })
        );

        await Promise.all([
          ...deletePromises,
          ...updatePromises,
          ...addPromises
        ]);

        toast.success(t('treatmentPlanPage.updateSuccess'));
        goBack();
        return;
      }

      // Create new treatment plan
      const treatmentPlan = await createTreatmentPlanMutation.mutateAsync({
        patientId: props.patientId,
        dentistId: dentistIdToUse,
        title: values.name,
        description: values.description || null,
        procedures
      });

      // Create appointments for scheduled visits
      if (values.visits.length > 0) {
        const visitsWithDates = values.visits.filter(
          (visit: Visit) => visit.scheduledDateTime
        );
        if (visitsWithDates.length > 0) {
          const appointmentPromises = visitsWithDates.map((visit: Visit) => {
            const startTime = visit.scheduledDateTime as Date;
            const endTime = addMinutes(
              startTime,
              durationToMinutes(visit.duration)
            );
            const visitDentistId = visit.dentistId || dentistIdToUse;
            return createAppointmentMutation.mutateAsync({
              patientId: props.patientId,
              dentistId: visitDentistId,
              treatmentPlanId: treatmentPlan.id,
              title: visit.name || null,
              startTime: startTime.toISOString(),
              endTime: endTime.toISOString(),
              notes: visit.description || null,
              status: 'scheduled'
            });
          });
          try {
            await Promise.all(appointmentPromises);
          } catch {
            // Continue even if appointment creation fails
          }
        }
      }

      // Create invoice if requested
      if (values.createInvoice) {
        const optimisticProcedures: InvoiceProcedure[] = procedures.map(
          (proc) => ({
            id: crypto.randomUUID(),
            name: proc.name,
            description: proc.description,
            toothNumber: proc.toothNumber,
            status: 'pending',
            stepOrder: proc.stepOrder,
            cost: proc.cost,
            scheduledAt: proc.scheduledAt
          })
        );
        try {
          await createInvoiceMutation.mutateAsync({
            patientId: props.patientId,
            treatmentPlanId: treatmentPlan.id,
            title: treatmentPlan.title,
            totalAmount: treatmentPlan.estimatedCost,
            notes: treatmentPlan.description ?? null,
            procedures: optimisticProcedures,
            totalDurationMinutes: 0
          });
          refetchNotifications(queryClient);
        } catch {
          // Continue even if invoice creation fails
        }
      }

      toast.success(t('treatmentPlanPage.createSuccess'));
      goBack();
    } catch {
      toast.error(t('errors.default'));
    }
  });

  const isSubmitting =
    createTreatmentPlanMutation.isPending ||
    updateTreatmentPlanMutation.isPending ||
    addProcedureMutation.isPending ||
    updateProcedureMutation.isPending ||
    deleteProcedureMutation.isPending ||
    createInvoiceMutation.isPending ||
    createAppointmentMutation.isPending;

  const { role } = usePermissions();
  const isDentistRole = role === 'dentist';

  // Calculate total cost
  const totalCost = useMemo(() => {
    return visits.reduce((sum, visit, index) => {
      const price = form.watch(`visits.${index}.price`) ?? 0;
      return sum + price;
    }, 0);
  }, [form, visits]);

  return {
    form,
    onSubmit,
    isSubmitting,
    isEditMode,
    patientData: props.patientData,
    treatmentPlanData: props.treatmentPlanData,
    visits,
    addVisit,
    removeVisit,
    moveVisit,
    expandedVisitIndex,
    toggleVisitExpanded,
    branches: branchOptions,
    isBranchesLoading: branchesQuery.isFetching,
    dentists: dentistOptions,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    defaultDentistId: resolvedDentistId,
    isDentistRole,
    showCreateInvoice,
    totalCost,
    goBack,
    shouldScrollToNewVisit,
    setShouldScrollToNewVisit
  };
}
