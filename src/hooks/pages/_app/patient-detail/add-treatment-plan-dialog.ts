import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import type { InvoiceProcedure } from '@/api/invoices/types';
import { refetchNotifications } from '@/api/notifications';
import type { PatientSummaryListResponse } from '@/api/patients';
import type {
  TreatmentPlanListResponse,
  TreatmentPlanResponse
} from '@/api/treatment-plans/types';
import {
  type AddTreatmentPlanFormSchema,
  type Visit,
  createAddTreatmentPlanFormSchema,
  createEmptyVisit
} from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Resolver, useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { usePermissions, useSession } from '@/hooks/common';
import {
  type AddTreatmentPlanDialogPatient,
  useDialogsStore
} from '@/stores/dialogs';

export type UseAddTreatmentPlanDialogHook = ReturnType<
  typeof useAddTreatmentPlanDialog
>;

export type TreatmentPlanToEdit = TreatmentPlanListResponse['data'][number];

export interface UseAddTreatmentPlanDialogProps {
  patientId?: string;
  dentistId?: string;
  defaultPatient?: AddTreatmentPlanDialogPatient | null;

  useStore?: boolean;
}

type PatientOption = PatientSummaryListResponse['data'][number];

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

type ProcedureItem = NonNullable<TreatmentPlanResponse['procedures']>[number];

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
    const normalizedTeethData = proc.teethData as Record<
      string,
      {
        toothNumber: number;
        status: 'healthy' | 'warning' | 'danger';
        treatmentIds?: string[];
        comment?: string | null;
      }
    >;
    Object.entries(normalizedTeethData).forEach(([key, tooth]) => {
      teethData[key] = {
        toothNumber: tooth.toothNumber,
        status: tooth.status,
        treatmentIds: tooth.treatmentIds ?? [],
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
      treatmentIds: [],
      comment: commentsMap[toothNum]
    };
  }
  return teethData;
}

function mapProceduresToVisits(procedures: ProcedureItem[]): Visit[] {
  return procedures
    .sort((a, b) => a.stepOrder - b.stepOrder)
    .map((proc): Visit => {
      const teethData = buildTeethDataFromProcedure(proc);
      let scheduledDateTime: Date | undefined;

      const appointmentData = proc.appointment as
        | { startTime: string | Date }
        | null
        | undefined;
      if (appointmentData?.startTime) {
        scheduledDateTime =
          appointmentData.startTime instanceof Date
            ? appointmentData.startTime
            : new Date(appointmentData.startTime);
      } else if (proc.scheduledAt) {
        scheduledDateTime =
          proc.scheduledAt instanceof Date
            ? proc.scheduledAt
            : new Date(String(proc.scheduledAt));
      }

      return {
        id: proc.id,
        name: proc.name,
        description: proc.description ?? undefined,
        duration: undefined,
        scheduledDateTime,
        price: proc.cost,
        dentistId: proc.dentistId ?? undefined,
        intervalValue: 1,
        intervalUnit: 'day',
        teethData,
        stockItems: []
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
    const notes = extractNotesFromTeethData(visit.teethData);
    const scheduledAt = visit.scheduledDateTime
      ? visit.scheduledDateTime.toISOString()
      : null;
    if (visit.id && originalMap.has(visit.id)) {
      seenIds.add(visit.id);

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

export function useAddTreatmentPlanDialog(
  props: UseAddTreatmentPlanDialogProps = {}
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { useStore = false } = props;

  const storeIsOpen = useDialogsStore((state) =>
    state.isOpen('addTreatmentPlan')
  );
  const storeOpenOptions = useDialogsStore((state) =>
    state.getData('addTreatmentPlan')
  );
  const closeFn = useDialogsStore((state) => state.close);
  const storeClose = useCallback(() => closeFn('addTreatmentPlan'), [closeFn]);

  const [localIsOpen, setLocalIsOpen] = useState(false);

  const isOpen = useStore ? storeIsOpen : localIsOpen;
  const showPatientSelect = false;

  const propsPatientId = props.patientId ?? storeOpenOptions?.patientId ?? '';
  const propsDentistId = props.dentistId ?? storeOpenOptions?.dentistId ?? '';

  const [visitsConfirmed, setVisitsConfirmed] = useState(false);
  const [editingTreatmentPlan, setEditingTreatmentPlan] =
    useState<TreatmentPlanToEdit | null>(null);
  const closeDialogTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;
  const isEditMode = !!editingTreatmentPlan;

  const formSchema = useMemo(() => createAddTreatmentPlanFormSchema(t), [t]);

  const form = useForm<AddTreatmentPlanFormSchema>({
    defaultValues: {
      patientId: propsPatientId,
      name: '',
      description: '',
      branchId: '',
      hasMultipleVisits: false,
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

  const effectivePatientId = propsPatientId;

  useEffect(() => {
    if (useStore && storeIsOpen) {
      const patientId = storeOpenOptions?.patientId ?? props.patientId ?? '';
      form.reset({
        patientId,
        name: '',
        description: '',
        branchId: '',
        hasMultipleVisits: false,
        visits: [],
        duration: undefined,
        createInvoice: true
      });
    }
  }, [
    useStore,
    storeIsOpen,
    storeOpenOptions?.patientId,
    props.patientId,
    form
  ]);

  const patientsSummaryQuery = api.patients.hooks.useGetPatientsSummary(
    { page: 1, limit: 100 },
    { enabled: false }
  );

  const patientOptions = useMemo<PatientOption[]>(() => {
    const summary = patientsSummaryQuery.data?.data ?? [];
    const seeded: PatientOption[] = [];

    const addPatient = (patient?: AddTreatmentPlanDialogPatient | null) => {
      if (!patient) return;
      if (seeded.some((item) => item.id === patient.id)) return;
      seeded.push({
        id: patient.id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        customId: patient.customId ?? null,
        photoUrl: patient.photoUrl ?? null
      });
    };

    addPatient(storeOpenOptions?.patient ?? null);
    addPatient(props.defaultPatient ?? null);

    const combined = [...seeded];
    summary.forEach((patient) => {
      if (!combined.some((item) => item.id === patient.id)) {
        combined.push(patient);
      }
    });

    return combined;
  }, [
    storeOpenOptions?.patient,
    props.defaultPatient,
    patientsSummaryQuery.data
  ]);

  const appointmentsPrefetchQuery = useQuery({
    ...api.appointments.queryOptions.list({
      patientId: effectivePatientId,
      limit: 100
    }),
    enabled: !!effectivePatientId
  });

  const isAppointmentsReady =
    appointmentsPrefetchQuery.isSuccess || appointmentsPrefetchQuery.isError;

  const createTreatmentPlanMutation =
    api.treatmentPlans.hooks.useCreateTreatmentPlan();
  const updateTreatmentPlanMutation =
    api.treatmentPlans.hooks.useUpdateTreatmentPlan();
  const addProcedureMutation = api.treatmentPlans.hooks.useAddProcedure();
  const updateProcedureMutation = api.treatmentPlans.hooks.useUpdateProcedure();
  const deleteProcedureMutation = api.treatmentPlans.hooks.useDeleteProcedure();
  const createInvoiceMutation = api.invoices.hooks.useCreateInvoice();

  const hasProceduresFromList =
    editingTreatmentPlan?.procedures &&
    editingTreatmentPlan.procedures.length > 0;
  const shouldFetchTreatmentPlanDetail =
    isOpen && isEditMode && !!editingTreatmentPlan && !hasProceduresFromList;
  const treatmentPlanDetailQuery = api.treatmentPlans.hooks.useGetTreatmentPlan(
    editingTreatmentPlan?.id ?? '',
    { enabled: shouldFetchTreatmentPlanDetail }
  );

  const invoiceForTreatmentPlanQuery = api.invoices.hooks.useGetInvoices(
    { treatmentPlanId: editingTreatmentPlan?.id, limit: 1 },
    { enabled: isOpen && isEditMode && !!editingTreatmentPlan?.id }
  );

  const hasExistingInvoice = useMemo(() => {
    const invoices = invoiceForTreatmentPlanQuery.data?.data ?? [];
    return invoices.some((inv) => inv.status !== 'cancelled');
  }, [invoiceForTreatmentPlanQuery.data]);

  const showCreateInvoice = !isEditMode || !hasExistingInvoice;

  const appointmentsQuery = appointmentsPrefetchQuery;

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );
  const dentistOptions = useMemo(() => {
    return dentistsSummaryQuery.data?.data ?? [];
  }, [dentistsSummaryQuery.data?.data]);

  const branchesQuery = api.branches.hooks.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: isOpen }
  );

  const branchOptions = useMemo(() => {
    return branchesQuery.data?.data ?? [];
  }, [branchesQuery.data?.data]);

  const defaultBranchId = useMemo(() => {
    const branches = branchOptions;
    if (branches.length === 0) return '';

    const mainBranch = branches.find((b) => b.isMain);
    return mainBranch?.id ?? branches[0]?.id ?? '';
  }, [branchOptions]);

  const fallbackDentistId = useMemo(() => {
    if (!currentUserId) return null;
    return (
      dentistOptions.find((dentist) => dentist.userId === currentUserId)?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const resolvedDentistId = useMemo(() => {
    const normalizedDentistId = propsDentistId?.trim();
    return normalizedDentistId || fallbackDentistId || '';
  }, [propsDentistId, fallbackDentistId]);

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

  const hasMultipleVisits = form.watch('hasMultipleVisits');

  const [visitsPopulatedForPlanId, setVisitsPopulatedForPlanId] = useState<
    string | null
  >(null);

  const proceduresFromList = editingTreatmentPlan?.procedures;
  const proceduresFromDetail = treatmentPlanDetailQuery.data?.procedures;
  const proceduresToUse = proceduresFromList ?? proceduresFromDetail;

  const proceduresToUseRef = useRef<ProcedureItem[]>([]);
  useEffect(() => {
    proceduresToUseRef.current = proceduresToUse ?? [];
  }, [proceduresToUse]);

  useEffect(() => {
    if (
      isEditMode &&
      editingTreatmentPlan &&
      proceduresToUse &&
      visitsPopulatedForPlanId !== editingTreatmentPlan.id
    ) {
      const mappedVisits = mapProceduresToVisits(proceduresToUse);
      if (mappedVisits.length > 0) {
        replace(mappedVisits);
        form.setValue('hasMultipleVisits', true);
        setVisitsConfirmed(true);
      }
      setVisitsPopulatedForPlanId(editingTreatmentPlan.id);
    }
  }, [
    isEditMode,
    editingTreatmentPlan,
    proceduresToUse,
    visitsPopulatedForPlanId,
    replace,
    form
  ]);

  const openDialog = useCallback(
    (treatmentPlan?: TreatmentPlanToEdit) => {
      if (!isAppointmentsReady) {
        toast.info(t('patientDetail.treatmentPlanDialog.loadingProcedures'), {
          duration: 2000
        });
        return;
      }

      if (closeDialogTimeoutRef.current) {
        clearTimeout(closeDialogTimeoutRef.current);
        closeDialogTimeoutRef.current = null;
      }
      if (treatmentPlan) {
        setEditingTreatmentPlan(treatmentPlan);
        form.reset({
          patientId: propsPatientId,
          name: treatmentPlan.title,
          description: treatmentPlan.description ?? '',
          branchId: defaultBranchId,
          hasMultipleVisits: false,
          visits: [],
          duration: undefined
        });
      }
      setLocalIsOpen(true);
    },
    [form, isAppointmentsReady, t, defaultBranchId, propsPatientId]
  );

  const closeDialog = useCallback(() => {
    if (useStore) {
      storeClose();
    } else {
      setLocalIsOpen(false);
    }

    if (closeDialogTimeoutRef.current) {
      clearTimeout(closeDialogTimeoutRef.current);
      closeDialogTimeoutRef.current = null;
    }

    closeDialogTimeoutRef.current = setTimeout(() => {
      closeDialogTimeoutRef.current = null;
      form.reset();
      setVisitsConfirmed(false);
      setEditingTreatmentPlan(null);
      setVisitsPopulatedForPlanId(null);
    }, 300);
  }, [form, storeClose, useStore]);

  const initializeVisits = useCallback(() => {
    if (visits.length === 0) {
      append(createEmptyVisit(), { shouldFocus: false });
    }
    form.setValue('hasMultipleVisits', true);
  }, [visits.length, append, form]);

  const addVisit = useCallback(() => {
    append(createEmptyVisit(), { shouldFocus: false });
  }, [append]);

  const removeVisit = useCallback(
    (index: number) => {
      remove(index);

      if (visits.length <= 1) {
        form.setValue('hasMultipleVisits', false);
      }
    },
    [remove, visits.length, form]
  );

  const moveVisit = useCallback(
    (fromIndex: number, toIndex: number) => {
      move(fromIndex, toIndex);
    },
    [move]
  );

  const clearVisits = useCallback(() => {
    form.setValue('visits', []);
    form.setValue('hasMultipleVisits', false);
    setVisitsConfirmed(false);
  }, [form]);

  const confirmVisits = useCallback(() => {
    const currentVisits = form.getValues('visits');
    const hasValidVisits = currentVisits.some((v) => v.name.trim() !== '');
    if (hasValidVisits) {
      form.trigger('visits');
      setVisitsConfirmed(true);
    } else {
      setTimeout(() => {
        form.setValue('visits', []);
        form.setValue('hasMultipleVisits', false);
        setVisitsConfirmed(false);
      }, 300);
    }
  }, [form]);

  const onSubmit = form.handleSubmit(async (values) => {
    const patientIdToUse = effectivePatientId;

    if (!patientIdToUse) {
      toast.error(
        t('patientDetail.treatmentPlanDialog.validation.patientRequired')
      );
      return;
    }

    if (!resolvedDentistId) {
      toast.error(
        t('patientDetail.addTreatmentPlanDialog.validation.dentistRequired')
      );
      return;
    }

    const procedures = mapVisitsToProcedures(values.visits, resolvedDentistId);

    try {
      if (isEditMode && editingTreatmentPlan) {
        const treatmentPlanId = editingTreatmentPlan.id;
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
          resolvedDentistId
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
        closeDialog();
        return;
      }

      const treatmentPlan = await createTreatmentPlanMutation.mutateAsync({
        patientId: patientIdToUse,
        dentistId: resolvedDentistId,
        branchId: values.branchId || null,
        title: values.name,
        description: values.description || null,
        procedures
      });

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
            patientId: patientIdToUse,
            treatmentPlanId: treatmentPlan.id,
            title: treatmentPlan.title,
            totalAmount: treatmentPlan.estimatedCost,
            notes: treatmentPlan.description ?? null,
            procedures: optimisticProcedures,
            totalDurationMinutes: 0
          });
          refetchNotifications(queryClient);
        } catch {
          toast.error(t('errors.default'));
        }
      }
    } catch {
      toast.error(t('errors.default'));
    }
    closeDialog();
  });

  const isSubmitting =
    createTreatmentPlanMutation.isPending ||
    updateTreatmentPlanMutation.isPending ||
    addProcedureMutation.isPending ||
    updateProcedureMutation.isPending ||
    deleteProcedureMutation.isPending ||
    createInvoiceMutation.isPending;

  const isLoadingAppointments = appointmentsQuery.isLoading;
  const { isDentist } = usePermissions();

  return {
    isOpen,
    openDialog,
    closeDialog,
    isEditMode,
    editingTreatmentPlan,
    form,
    onSubmit,
    isSubmitting,
    isLoadingAppointments,
    isAppointmentsReady,
    hasMultipleVisits,
    visits,
    visitsConfirmed,
    initializeVisits,
    addVisit,
    removeVisit,
    moveVisit,
    clearVisits,
    confirmVisits,
    patientId: effectivePatientId,
    branches: branchOptions,
    isBranchesLoading: branchesQuery.isFetching,

    showPatientSelect,
    patients: patientOptions,
    isPatientsLoading: patientsSummaryQuery.isFetching,
    hasPatientSelected: !!effectivePatientId,

    showCreateInvoice,

    dentists: dentistOptions,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    defaultDentistId: resolvedDentistId,
    isDentistRole: isDentist
  };
}
