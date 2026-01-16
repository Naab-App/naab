import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import { appointmentsListQueryOptions } from '@/api/appointments';
import { branches as branchesApi } from '@/api/branches';
import type { InvoiceProcedure } from '@/api/invoices/types';
import { refetchNotifications } from '@/api/notifications';
import { patients as patientsApi } from '@/api/patients';
import type { PatientSummaryListResponse } from '@/api/patients/types';
import type {
  TreatmentPlanListResponse,
  TreatmentPlanResponse
} from '@/api/treatment-plans/types';
import { authClient } from '@/lib/auth-client';
import {
  type AddTreatmentPlanFormSchema,
  type Visit,
  type VisitDurationOption,
  createAddTreatmentPlanFormSchema,
  createEmptyVisit
} from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addMinutes } from 'date-fns';
import {
  type Resolver,
  useFieldArray,
  useForm,
  useWatch
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { usePermissions } from '@/hooks/common';
import {
  type AddTreatmentPlanDialogPatient,
  useAddTreatmentPlanDialogStore
} from '@/stores/add-treatment-plan-dialog';

export type UseAddTreatmentPlanDialogHook = ReturnType<
  typeof useAddTreatmentPlanDialog
>;

export type TreatmentPlanToEdit = TreatmentPlanListResponse['data'][number];

export interface UseAddTreatmentPlanDialogProps {
  patientId?: string;
  dentistId?: string;
  defaultPatient?: AddTreatmentPlanDialogPatient | null;
  /** When true, uses the global Zustand store for dialog state (for keyboard shortcut). When false, uses local state. */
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

export function useAddTreatmentPlanDialog(
  props: UseAddTreatmentPlanDialogProps = {}
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { useStore = false } = props;

  // Store integration (only used when useStore is true)
  const storeIsOpen = useAddTreatmentPlanDialogStore((state) => state.isOpen);
  const storeOpenOptions = useAddTreatmentPlanDialogStore(
    (state) => state.openOptions
  );
  const isFromKeyboardShortcut = useAddTreatmentPlanDialogStore(
    (state) => state.isFromKeyboardShortcut
  );
  const storeClose = useAddTreatmentPlanDialogStore((state) => state.close);

  // Local state for when not using store (backwards compatibility)
  const [localIsOpen, setLocalIsOpen] = useState(false);

  // Determine if using store or local state based on useStore prop
  const isOpen = useStore ? storeIsOpen : localIsOpen;
  const showPatientSelect = useStore && isFromKeyboardShortcut;

  // Resolve patient ID from props, store options, or form
  const propsPatientId = props.patientId ?? storeOpenOptions?.patientId ?? '';
  const propsDentistId = props.dentistId ?? storeOpenOptions?.dentistId ?? '';

  const [visitsConfirmed, setVisitsConfirmed] = useState(false);
  const [editingTreatmentPlan, setEditingTreatmentPlan] =
    useState<TreatmentPlanToEdit | null>(null);
  const closeDialogTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionQuery = authClient.useSession();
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

  // Watch the selected patient ID from form
  const selectedPatientId = useWatch({
    control: form.control,
    name: 'patientId'
  });

  // Resolve the effective patient ID (form value takes precedence when showPatientSelect is true)
  const effectivePatientId = showPatientSelect
    ? (selectedPatientId ?? propsPatientId)
    : propsPatientId;

  // Reset form when store opens (only when useStore is true)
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

  // Fetch patients list when opened from keyboard shortcut
  const patientsSummaryQuery = patientsApi.useGetPatientsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen && showPatientSelect }
  );

  // Build patient options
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

    if (
      selectedPatientId &&
      !combined.some((item) => item.id === selectedPatientId)
    ) {
      combined.unshift({
        id: selectedPatientId,
        firstName: t('patientDetail.treatmentPlanDialog.loadingPatient'),
        lastName: '',
        customId: null,
        photoUrl: null
      });
    }

    return combined;
  }, [
    storeOpenOptions?.patient,
    props.defaultPatient,
    patientsSummaryQuery.data,
    selectedPatientId,
    t
  ]);

  // Always prefetch appointments (treatment procedures) for the patient
  // This ensures data is ready before dialog can open
  const appointmentsPrefetchQuery = useQuery({
    ...appointmentsListQueryOptions({
      patientId: effectivePatientId,
      limit: 100
    }),
    enabled: !!effectivePatientId
  });

  // When not showing patient select, require appointments to be ready
  // When showing patient select, don't block on appointments until patient is selected
  const isAppointmentsReady = showPatientSelect
    ? !effectivePatientId ||
      appointmentsPrefetchQuery.isSuccess ||
      appointmentsPrefetchQuery.isError
    : appointmentsPrefetchQuery.isSuccess || appointmentsPrefetchQuery.isError;

  // Use mutations - they now handle optimistic updates automatically
  const createTreatmentPlanMutation =
    api.treatmentPlans.useCreateTreatmentPlan();
  const updateTreatmentPlanMutation =
    api.treatmentPlans.useUpdateTreatmentPlan();
  const addProcedureMutation = api.treatmentPlans.useAddProcedure();
  const updateProcedureMutation = api.treatmentPlans.useUpdateProcedure();
  const deleteProcedureMutation = api.treatmentPlans.useDeleteProcedure();
  const createInvoiceMutation = api.invoices.useCreateInvoice();
  const createAppointmentMutation = api.appointments.useCreateAppointment();

  const hasProceduresFromList =
    editingTreatmentPlan?.procedures &&
    editingTreatmentPlan.procedures.length > 0;
  const shouldFetchTreatmentPlanDetail =
    isOpen && isEditMode && !!editingTreatmentPlan && !hasProceduresFromList;
  const treatmentPlanDetailQuery = api.treatmentPlans.useGetTreatmentPlan(
    editingTreatmentPlan?.id ?? '',
    { enabled: shouldFetchTreatmentPlanDetail }
  );

  // Query invoices to check if one already exists for this treatment plan (edit mode only)
  const invoiceForTreatmentPlanQuery = api.invoices.useGetInvoices(
    { treatmentPlanId: editingTreatmentPlan?.id, limit: 1 },
    { enabled: isOpen && isEditMode && !!editingTreatmentPlan?.id }
  );

  // Check if an active (non-cancelled) invoice exists for this treatment plan
  const hasExistingInvoice = useMemo(() => {
    const invoices = invoiceForTreatmentPlanQuery.data?.data ?? [];
    return invoices.some((inv) => inv.status !== 'cancelled');
  }, [invoiceForTreatmentPlanQuery.data]);

  // Show createInvoice checkbox only when creating or editing without existing invoice
  const showCreateInvoice = !isEditMode || !hasExistingInvoice;

  // Use the prefetched appointments data in edit mode
  // (keeping reference for backwards compatibility, but data comes from prefetch)
  const appointmentsQuery = appointmentsPrefetchQuery;

  const dentistsSummaryQuery = api.dentists.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );
  const dentistOptions = useMemo(() => {
    return dentistsSummaryQuery.data?.data ?? [];
  }, [dentistsSummaryQuery.data?.data]);

  // Fetch branches for selection
  const branchesQuery = branchesApi.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: isOpen }
  );

  // Build branch options from branches query
  const branchOptions = useMemo(() => {
    return branchesQuery.data?.data ?? [];
  }, [branchesQuery.data?.data]);

  // Get first branch as default
  const defaultBranchId = useMemo(() => {
    const branches = branchOptions;
    if (branches.length === 0) return '';
    // Prefer main branch, otherwise first active one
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

  // Update branchId when defaultBranchId becomes available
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

  // Track if we've already populated visits for the current treatment plan
  const [visitsPopulatedForPlanId, setVisitsPopulatedForPlanId] = useState<
    string | null
  >(null);

  const proceduresFromList = editingTreatmentPlan?.procedures;
  const proceduresFromDetail = treatmentPlanDetailQuery.data?.procedures;
  const proceduresToUse = proceduresFromList ?? proceduresFromDetail;

  // Store procedures in a ref to avoid stale closure issues in onSubmit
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
      // Block dialog opening until appointments are prefetched (only when not showing patient select)
      if (!showPatientSelect && !isAppointmentsReady) {
        toast.info(t('patientDetail.treatmentPlanDialog.loadingProcedures'), {
          duration: 2000
        });
        return;
      }

      // Cancel any pending close dialog timeout to prevent state reset race condition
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
    [
      form,
      isAppointmentsReady,
      showPatientSelect,
      t,
      defaultBranchId,
      propsPatientId
    ]
  );

  const closeDialog = useCallback(() => {
    // Close store or local state based on mode
    if (useStore) {
      storeClose();
    } else {
      setLocalIsOpen(false);
    }

    // Ensure we never stack multiple pending reset timeouts
    if (closeDialogTimeoutRef.current) {
      clearTimeout(closeDialogTimeoutRef.current);
      closeDialogTimeoutRef.current = null;
    }
    // Store the timeout ID so it can be cancelled if dialog is re-opened
    closeDialogTimeoutRef.current = setTimeout(() => {
      closeDialogTimeoutRef.current = null;
      form.reset();
      setVisitsConfirmed(false);
      setEditingTreatmentPlan(null);
      setVisitsPopulatedForPlanId(null);
    }, 300);
  }, [form, storeClose, useStore]);

  const initializeVisits = useCallback(() => {
    // Initialize with one empty visit if no visits exist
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
      // If all visits removed, reset hasMultipleVisits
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

  // Called when user confirms visits from step 2 (going back)
  const confirmVisits = useCallback(() => {
    // Only confirm if there are visits with content
    const currentVisits = form.getValues('visits');
    const hasValidVisits = currentVisits.some((v) => v.name.trim() !== '');
    if (hasValidVisits) {
      setVisitsConfirmed(true);
    } else {
      // If no valid visits, delay the cleanup until after the animation completes
      // This prevents the UI from shrinking before the step transition animation finishes
      setTimeout(() => {
        form.setValue('visits', []);
        form.setValue('hasMultipleVisits', false);
        setVisitsConfirmed(false);
      }, 300); // Match the DialogStack animation duration
    }
  }, [form]);

  const onSubmit = form.handleSubmit(async (values) => {
    // Get the patient ID to use (from form or props)
    const patientIdToUse = showPatientSelect
      ? values.patientId
      : effectivePatientId;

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

    // Build procedures array from visits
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
        // Use ref to get the latest procedures value (avoids stale closure)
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

      // Create mutation - estimatedCost is auto-calculated by backend from procedures
      // branchId is removed as it's not supported by the treatment plan API
      const treatmentPlan = await createTreatmentPlanMutation.mutateAsync({
        patientId: patientIdToUse,
        dentistId: resolvedDentistId,
        title: values.name,
        description: values.description || null,
        procedures
      });

      // Create appointments in parallel for visits with scheduled dates
      // Appointment mutations now handle optimistic updates automatically
      if (values.hasMultipleVisits && values.visits.length > 0) {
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
            const visitDentistId = visit.dentistId || resolvedDentistId;
            return createAppointmentMutation.mutateAsync({
              patientId: patientIdToUse,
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
            toast.error(t('errors.default'));
          }
        }
      }

      // Create invoice optimistically if checkbox is checked - mutation handles it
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
    createInvoiceMutation.isPending ||
    createAppointmentMutation.isPending;

  const isLoadingAppointments = appointmentsQuery.isLoading;
  const { role } = usePermissions();
  const isDentistRole = role === 'dentist';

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
    // Patient selection props (for global dialog)
    showPatientSelect,
    patients: patientOptions,
    isPatientsLoading: patientsSummaryQuery.isFetching,
    hasPatientSelected: !!effectivePatientId,
    // Invoice creation props
    showCreateInvoice,
    // Dentist selection props (for visit-level doctor override)
    dentists: dentistOptions,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    defaultDentistId: resolvedDentistId,
    isDentistRole
  };
}
