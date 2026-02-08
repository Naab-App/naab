import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import type { InvoiceProcedure } from '@/api/invoices/types';
import { refetchNotifications } from '@/api/notifications';
import type { PatientResponse } from '@/api/patients/types';
import {
  assignProcedureStockItemsFn,
  removeProcedureStockItemFn
} from '@/api/treatment-plans/requests';
import type {
  ProcedureStockItemsResponse,
  TreatmentPlanResponse
} from '@/api/treatment-plans/types';
import { ApiError } from '@/lib/errors/api-error';
import { ERROR_CODE_TO_I18N_KEY } from '@/lib/errors/constants';
import {
  type AddTreatmentPlanFormSchema,
  VISIT_DURATION_OPTIONS,
  type Visit,
  createAddTreatmentPlanFormSchema,
  createEmptyVisit
} from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
  type FieldErrors,
  type Resolver,
  useFieldArray,
  useForm
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions, useUnsavedChanges } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';

export type UseTreatmentPlanHook = ReturnType<typeof useTreatmentPlan>;

interface UseTreatmentPlanProps {
  patientId: string;
  treatmentPlanId: string;
  patientData: PatientResponse;
  treatmentPlanData: TreatmentPlanResponse | null;
  isNewPlan: boolean;
  addVisit?: boolean;
  visitDateTime?: string;
  visitDuration?: string;
}

type ProcedureItem = NonNullable<TreatmentPlanResponse['procedures']>[number];
const DURATION_TO_MINUTES: Record<string, number> = {
  '15m': 15,
  '30m': 30,
  '45m': 45,
  '1h': 60,
  '2h': 120,
  '3h': 180
};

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

interface StockItemForVisit {
  stockItemId: string;
  name: string;
  quantity: number;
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
  stockItems: StockItemForVisit[];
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
        : null,
      stockItems: visit.stockItems ?? []
    }));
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

function mapProceduresToVisits(
  procedures: ProcedureItem[],
  stockItemsMap: Map<string, StockItemForVisit[]> = new Map()
): Visit[] {
  return procedures
    .sort((a, b) => a.stepOrder - b.stepOrder)
    .map((proc) => {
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
      } else if (proc.scheduledAt && typeof proc.scheduledAt === 'string') {
        scheduledDateTime = new Date(proc.scheduledAt);
      } else if (proc.scheduledAt instanceof Date) {
        scheduledDateTime = proc.scheduledAt;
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
        intervalUnit: 'day' as const,
        teethData,
        stockItems: stockItemsMap.get(proc.id) ?? []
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
    stockItems: StockItemForVisit[];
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
    stockItems: StockItemForVisit[];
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
    const stockItems = visit.stockItems ?? [];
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
        scheduledAt,
        stockItems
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
        scheduledAt,
        stockItems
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
  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;
  const isEditMode = !props.isNewPlan;
  const isReadOnly =
    isEditMode && (props.treatmentPlanData?.isReadOnly ?? false);
  const [expandedVisitIndex, setExpandedVisitIndex] = useState<number | null>(
    null
  );
  const [highlightedVisitIndex, setHighlightedVisitIndex] = useState<
    number | null
  >(null);
  const [shouldScrollToNewVisit, setShouldScrollToNewVisit] = useState(false);
  const [shouldScrollToVisitError, setShouldScrollToVisitError] =
    useState(false);
  const hasAutoAddedVisitRef = useRef(false);
  const hasInitializedNewPlanRef = useRef(false);

  const formSchema = useMemo(() => createAddTreatmentPlanFormSchema(t), [t]);

  const form = useForm<AddTreatmentPlanFormSchema>({
    defaultValues: {
      patientId: props.patientId,
      name: props.treatmentPlanData?.title ?? '',
      description: props.treatmentPlanData?.description ?? '',
      branchId:
        (props.treatmentPlanData as { branchId?: string | null })?.branchId ??
        '',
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

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: true }
  );
  const dentistOptions = useMemo(() => {
    return dentistsSummaryQuery.data?.data ?? [];
  }, [dentistsSummaryQuery.data?.data]);

  const branchesQuery = api.branches.hooks.useGetBranches(
    { limit: 100, isActive: true },
    { enabled: true }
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
    return fallbackDentistId || '';
  }, [fallbackDentistId]);

  useEffect(() => {
    const currentBranchId = form.getValues('branchId');
    if (currentBranchId) return;

    if (!isEditMode && defaultBranchId) {
      form.setValue('branchId', defaultBranchId, { shouldDirty: false });
    }
  }, [defaultBranchId, form, isEditMode]);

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

  const proceduresToUseRef = useRef<ProcedureItem[]>([]);
  const originalStockItemsRef = useRef<Map<string, StockItemForVisit[]>>(
    new Map()
  );
  const hasLoadedStockItemsRef = useRef(false);

  useEffect(() => {
    proceduresToUseRef.current = props.treatmentPlanData?.procedures ?? [];
  }, [props.treatmentPlanData?.procedures]);

  useEffect(() => {
    if (
      isEditMode &&
      props.treatmentPlanData?.procedures &&
      visits.length === 0 &&
      !hasLoadedStockItemsRef.current
    ) {
      hasLoadedStockItemsRef.current = true;
      const procedures = props.treatmentPlanData.procedures;
      const treatmentPlanId = props.treatmentPlanData.id;

      const fetchStockItemsForProcedures = async () => {
        const stockItemsMap = new Map<string, StockItemForVisit[]>();

        const stockPromises = procedures.map(async (proc) => {
          try {
            const response: ProcedureStockItemsResponse =
              await queryClient.ensureQueryData(
                api.treatmentPlans.queryOptions.procedureStockItems(
                  treatmentPlanId,
                  proc.id
                )
              );
            const items: StockItemForVisit[] = response.data.map((item) => ({
              stockItemId: item.stockItem.id,
              name: item.stockItem.name,
              quantity: item.quantity
            }));
            return { procedureId: proc.id, items };
          } catch {
            return { procedureId: proc.id, items: [] };
          }
        });

        const results = await Promise.all(stockPromises);
        for (const result of results) {
          stockItemsMap.set(result.procedureId, result.items);
        }

        originalStockItemsRef.current = new Map(stockItemsMap);

        const mappedVisits = mapProceduresToVisits(procedures, stockItemsMap);
        if (mappedVisits.length > 0) {
          replace(mappedVisits);
          setTimeout(() => {
            form.reset(form.getValues(), {
              keepValues: true,
              keepDirty: false
            });
          }, 0);
          setExpandedVisitIndex(0);
        }
      };

      fetchStockItemsForProcedures();
    }
  }, [isEditMode, props.treatmentPlanData, visits.length, replace, form, queryClient]);

  useEffect(() => {
    if (
      !isEditMode ||
      !props.treatmentPlanData?.procedures ||
      visits.length === 0
    )
      return;
    if (!hasLoadedStockItemsRef.current) return;

    const procedures = props.treatmentPlanData.procedures;
    const dirtyFields = form.formState.dirtyFields;

    for (let i = 0; i < visits.length; i++) {
      const visit = visits[i];
      if (!visit.id) continue;

      const procedure = procedures.find((p) => p.id === visit.id);
      if (!procedure) continue;

      const appointmentData = procedure.appointment as
        | { startTime: string | Date }
        | null
        | undefined;
      if (!appointmentData?.startTime) continue;

      const isScheduledDateTimeDirty =
        dirtyFields.visits?.[i]?.scheduledDateTime;
      if (isScheduledDateTimeDirty) continue;

      const serverTime =
        appointmentData.startTime instanceof Date
          ? appointmentData.startTime
          : new Date(appointmentData.startTime);

      const currentFormValue = form.getValues(`visits.${i}.scheduledDateTime`);
      const currentTime = currentFormValue?.getTime();
      const serverTimeMs = serverTime.getTime();

      if (currentTime !== serverTimeMs) {
        form.setValue(`visits.${i}.scheduledDateTime`, serverTime, {
          shouldDirty: false,
          shouldValidate: false
        });
      }
    }
  }, [isEditMode, props.treatmentPlanData?.procedures, visits, form]);

  useEffect(() => {
    if (
      !isEditMode &&
      visits.length === 0 &&
      !hasInitializedNewPlanRef.current
    ) {
      hasInitializedNewPlanRef.current = true;
      const visitDefaults: Parameters<typeof createEmptyVisit>[0] = {};
      if (props.visitDateTime) {
        visitDefaults.scheduledDateTime = new Date(props.visitDateTime);
      }
      if (
        props.visitDuration &&
        VISIT_DURATION_OPTIONS.includes(
          props.visitDuration as (typeof VISIT_DURATION_OPTIONS)[number]
        )
      ) {
        visitDefaults.duration =
          props.visitDuration as (typeof VISIT_DURATION_OPTIONS)[number];
      }
      append(createEmptyVisit(visitDefaults), {
        shouldFocus: false
      });
      setTimeout(() => {
        form.reset(form.getValues(), { keepValues: true, keepDirty: false });
      }, 0);
      setExpandedVisitIndex(0);
      if (props.visitDateTime) {
        setShouldScrollToNewVisit(true);
      }
    }
  }, [
    isEditMode,
    visits.length,
    append,
    form,
    props.visitDateTime,
    props.visitDuration
  ]);

  useEffect(() => {
    if (
      props.addVisit &&
      isEditMode &&
      visits.length > 0 &&
      !hasAutoAddedVisitRef.current
    ) {
      hasAutoAddedVisitRef.current = true;
      const newIndex = visits.length;
      const visitDefaults: Parameters<typeof createEmptyVisit>[0] = {};
      if (props.visitDateTime) {
        visitDefaults.scheduledDateTime = new Date(props.visitDateTime);
      }
      if (
        props.visitDuration &&
        VISIT_DURATION_OPTIONS.includes(
          props.visitDuration as (typeof VISIT_DURATION_OPTIONS)[number]
        )
      ) {
        visitDefaults.duration =
          props.visitDuration as (typeof VISIT_DURATION_OPTIONS)[number];
      }
      append(createEmptyVisit(visitDefaults), { shouldFocus: false });
      setExpandedVisitIndex(newIndex);
      setHighlightedVisitIndex(newIndex);
      setShouldScrollToNewVisit(true);
    }
  }, [
    props.addVisit,
    props.visitDateTime,
    props.visitDuration,
    isEditMode,
    visits.length,
    append
  ]);

  const createTreatmentPlanMutation =
    api.treatmentPlans.hooks.useCreateTreatmentPlan();
  const updateTreatmentPlanMutation =
    api.treatmentPlans.hooks.useUpdateTreatmentPlan();
  const addProcedureMutation = api.treatmentPlans.hooks.useAddProcedure();
  const updateProcedureMutation = api.treatmentPlans.hooks.useUpdateProcedure();
  const deleteProcedureMutation = api.treatmentPlans.hooks.useDeleteProcedure();
  const createInvoiceMutation = api.invoices.hooks.useCreateInvoice();
  const checkConflictMutation = api.appointments.hooks.useCheckConflict();

  const checkVisitConflict = useCallback(
    async (
      visitIndex: number,
      scheduledDateTime: Date | undefined,
      duration: string,
      dentistId: string | undefined
    ) => {
      const fieldPath = `visits.${visitIndex}.scheduledDateTime` as const;

      if (!scheduledDateTime) {
        form.clearErrors(fieldPath);
        return;
      }

      const durationMinutes = DURATION_TO_MINUTES[duration] ?? 30;
      const startTime = scheduledDateTime;
      const endTime = new Date(
        startTime.getTime() + durationMinutes * 60 * 1000
      );

      try {
        await checkConflictMutation.mutateAsync({
          patientId: props.patientId,
          dentistId: dentistId || undefined,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString()
        });
        form.clearErrors(fieldPath);
      } catch (error) {
        const apiError = ApiError.from(error);
        const errorCode = apiError.code;
        const i18nKey = errorCode
          ? ERROR_CODE_TO_I18N_KEY[errorCode]
          : undefined;
        const message = i18nKey ? t(i18nKey) : apiError.message;
        form.setError(fieldPath, { type: 'server', message });
      }
    },
    [checkConflictMutation, form, props.patientId, t]
  );

  const createConflictChecker = useCallback(
    (visitIndex: number) => {
      return async (params: {
        date: Date;
        durationMinutes: number;
      }): Promise<string | null> => {
        const { date, durationMinutes } = params;
        const dentistId = form.getValues(`visits.${visitIndex}.dentistId`);
        const startTime = date;
        const endTime = new Date(
          startTime.getTime() + durationMinutes * 60 * 1000
        );

        try {
          await checkConflictMutation.mutateAsync({
            patientId: props.patientId,
            dentistId: dentistId || fallbackDentistId || undefined,
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString()
          });
          return null;
        } catch (error) {
          const apiError = ApiError.from(error);
          const errorCode = apiError.code;
          const i18nKey = errorCode
            ? ERROR_CODE_TO_I18N_KEY[errorCode]
            : undefined;
          return i18nKey ? t(i18nKey) : apiError.message;
        }
      };
    },
    [checkConflictMutation, form, props.patientId, t, fallbackDentistId]
  );

  const addVisit = useCallback(() => {
    const newIndex = visits.length;
    append(createEmptyVisit(), { shouldFocus: false });

    setExpandedVisitIndex(newIndex);
    setHighlightedVisitIndex(newIndex);
    setShouldScrollToNewVisit(true);
  }, [append, visits.length]);

  const [cannotDeleteDialogState, setCannotDeleteDialogState] = useState<{
    open: boolean;
    paymentStatus: 'paid' | 'partial' | null;
  }>({ open: false, paymentStatus: null });

  const tryRemoveVisit = useCallback(
    (index: number) => {
      const visit = visits[index];
      if (!visit) return;

      const paymentInfo = props.treatmentPlanData?.procedures?.find(
        (p) => p.id === visit.id
      );
      const paidAmount = paymentInfo?.paidAmount ?? 0;
      const cost = paymentInfo?.cost ?? 0;

      if (paidAmount > 0) {
        const status = paidAmount >= cost && cost > 0 ? 'paid' : 'partial';
        setCannotDeleteDialogState({ open: true, paymentStatus: status });
        return;
      }

      remove(index);
      if (expandedVisitIndex === index) {
        setExpandedVisitIndex(null);
      } else if (expandedVisitIndex !== null && expandedVisitIndex > index) {
        setExpandedVisitIndex(expandedVisitIndex - 1);
      }
    },
    [visits, props.treatmentPlanData?.procedures, remove, expandedVisitIndex]
  );

  const closeCannotDeleteDialog = useCallback(() => {
    setCannotDeleteDialogState({ open: false, paymentStatus: null });
  }, []);

  const resetVisit = useCallback(
    (index: number) => {
      const emptyVisit = createEmptyVisit();
      form.setValue(`visits.${index}`, emptyVisit, {
        shouldDirty: true,
        shouldValidate: true
      });
    },
    [form]
  );

  const moveVisit = useCallback(
    (fromIndex: number, toIndex: number) => {
      move(fromIndex, toIndex);
      setExpandedVisitIndex(toIndex);
    },
    [move]
  );

  const toggleVisitExpanded = useCallback((index: number) => {
    setExpandedVisitIndex((prev) => (prev === index ? null : index));
  }, []);

  const goBack = useCallback(() => {
    navigate({
      to: '/patients/$patientId',
      params: { patientId: props.patientId },
      search: { tab: 'treatment-plans' }
    });
  }, [navigate, props.patientId]);

  const onInvalid = useCallback(
    (errors: FieldErrors<AddTreatmentPlanFormSchema>) => {
      const hasTopLevelErrors = errors.name || errors.branchId;
      if (hasTopLevelErrors) return;

      const visitErrors = errors.visits;
      if (!visitErrors || !Array.isArray(visitErrors)) return;

      const firstErrorIndex = visitErrors.findIndex((err) => err !== undefined);
      if (firstErrorIndex !== -1) {
        setExpandedVisitIndex(firstErrorIndex);
        setShouldScrollToVisitError(true);
      }
    },
    []
  );

  const onSubmit = form.handleSubmit(async (values) => {
    if (isReadOnly) {
      toast.error(t('treatmentPlanPage.readOnlyArchivedBranchToast'));
      return;
    }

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
            description: values.description || null,
            branchId: values.branchId || null,
            dentistId: dentistIdToUse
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

        await Promise.all([...deletePromises, ...updatePromises]);
        const addedProcedures = await Promise.all(addPromises);

        if (values.branchId) {
          const stockSyncPromises: Promise<unknown>[] = [];

          for (const updatedProc of changes.updated) {
            const originalItems =
              originalStockItemsRef.current.get(updatedProc.id) ?? [];
            const newItems = updatedProc.stockItems;

            const originalItemIds = new Set(
              originalItems.map((item) => item.stockItemId)
            );
            const newItemIds = new Set(
              newItems.map((item) => item.stockItemId)
            );

            for (const originalItem of originalItems) {
              if (!newItemIds.has(originalItem.stockItemId)) {
                stockSyncPromises.push(
                  removeProcedureStockItemFn(
                    treatmentPlanId,
                    updatedProc.id,
                    originalItem.stockItemId
                  ).catch(() => void 0)
                );
              }
            }

            const itemsToAdd = newItems.filter(
              (item) => !originalItemIds.has(item.stockItemId)
            );
            if (itemsToAdd.length > 0) {
              stockSyncPromises.push(
                assignProcedureStockItemsFn(treatmentPlanId, updatedProc.id, {
                  items: itemsToAdd.map((item) => ({
                    stockItemId: item.stockItemId,
                    branchId: values.branchId!,
                    quantity: item.quantity
                  }))
                }).catch(() => void 0)
              );
            }
          }

          const addedProceduresWithStock = changes.added.filter(
            (proc) => proc.stockItems.length > 0
          );
          for (const addedProc of addedProcedures) {
            const matchingVisit = addedProceduresWithStock.find(
              (v) => v.stepOrder === addedProc.stepOrder
            );
            if (matchingVisit && matchingVisit.stockItems.length > 0) {
              stockSyncPromises.push(
                assignProcedureStockItemsFn(treatmentPlanId, addedProc.id, {
                  items: matchingVisit.stockItems.map((item) => ({
                    stockItemId: item.stockItemId,
                    branchId: values.branchId!,
                    quantity: item.quantity
                  }))
                }).catch(() => void 0)
              );
            }
          }

          if (stockSyncPromises.length > 0) {
            try {
              await Promise.all(stockSyncPromises);
              queryClient.invalidateQueries({
                queryKey: api.stock.keys.lists()
              });
              queryClient.invalidateQueries({
                queryKey: api.stock.keys.branchStocks()
              });
            } catch {
              void 0;
            }
          }
        }

        queryClient.invalidateQueries({
          queryKey: api.appointments.keys.lists()
        });
        toast.success(t('treatmentPlanPage.updateSuccess'));
        skipBlockingAndNavigate(goBack);
        return;
      }

      const treatmentPlan = await createTreatmentPlanMutation.mutateAsync({
        patientId: props.patientId,
        dentistId: dentistIdToUse,
        branchId: values.branchId || null,
        title: values.name,
        description: values.description || null,
        procedures
      });

      if (values.branchId && treatmentPlan.procedures) {
        const stockAssignmentPromises = procedures
          .filter((proc) => proc.stockItems.length > 0)
          .map((proc) => {
            const createdProcedure = treatmentPlan.procedures?.find(
              (p) => p.stepOrder === proc.stepOrder
            );
            if (!createdProcedure) return null;
            return assignProcedureStockItemsFn(
              treatmentPlan.id,
              createdProcedure.id,
              {
                items: proc.stockItems.map((item) => ({
                  stockItemId: item.stockItemId,
                  branchId: values.branchId!,
                  quantity: item.quantity
                }))
              }
            );
          })
          .filter(Boolean);

        if (stockAssignmentPromises.length > 0) {
          try {
            await Promise.all(stockAssignmentPromises);
            queryClient.invalidateQueries({ queryKey: api.stock.keys.lists() });
            queryClient.invalidateQueries({
              queryKey: api.stock.keys.branchStocks()
            });
          } catch {
            void 0;
          }
        }
      }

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
          void 0;
        }
      }

      toast.success(t('treatmentPlanPage.createSuccess'));
      skipBlockingAndNavigate(goBack);
    } catch {
      toast.error(t('errors.default'));
    }
  }, onInvalid);

  const isSubmitting =
    createTreatmentPlanMutation.isPending ||
    updateTreatmentPlanMutation.isPending ||
    addProcedureMutation.isPending ||
    updateProcedureMutation.isPending ||
    deleteProcedureMutation.isPending ||
    createInvoiceMutation.isPending;

  const { isDentist, hasPermission } = usePermissions();
  const canCreateTreatmentPlan = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_CREATE
  );
  const canUpdateTreatmentPlan = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_UPDATE
  );
  const canModifyTreatmentPlan = isEditMode
    ? canUpdateTreatmentPlan && !isReadOnly
    : canCreateTreatmentPlan;

  const totalCost = useMemo(() => {
    return visits.reduce((sum, _visit, index) => {
      const price = form.watch(`visits.${index}.price`) ?? 0;
      return sum + price;
    }, 0);
  }, [form, visits]);

  const hasChanges = form.formState.isDirty;

  const resetForm = useCallback(() => {
    form.reset();
  }, [form]);

  const { dialog: unsavedChangesDialog, skipBlockingAndNavigate } =
    useUnsavedChanges({
      isDirty: hasChanges,
      onLeave: resetForm
    });

  const procedurePaymentMap = useMemo(() => {
    const map = new Map<string, { paidAmount: number; cost: number }>();
    if (!props.treatmentPlanData?.procedures) return map;
    for (const proc of props.treatmentPlanData.procedures) {
      map.set(proc.id, {
        paidAmount: proc.paidAmount ?? 0,
        cost: proc.cost
      });
    }
    return map;
  }, [props.treatmentPlanData?.procedures]);

  const getVisitPaymentStatus = useCallback(
    (visitId: string): 'paid' | 'partial' | 'unpaid' | null => {
      if (!isEditMode) return null;
      const payment = procedurePaymentMap.get(visitId);
      if (!payment) return null;
      if (payment.paidAmount >= payment.cost && payment.cost > 0) return 'paid';
      if (payment.paidAmount > 0) return 'partial';
      return 'unpaid';
    },
    [isEditMode, procedurePaymentMap]
  );

  const getVisitPaidAmount = useCallback(
    (visitId: string): number => {
      return procedurePaymentMap.get(visitId)?.paidAmount ?? 0;
    },
    [procedurePaymentMap]
  );

  return {
    form,
    onSubmit: canModifyTreatmentPlan ? onSubmit : undefined,
    isSubmitting,
    isEditMode,
    isReadOnly,
    hasChanges,
    patientData: props.patientData,
    treatmentPlanData: props.treatmentPlanData,
    visits,
    addVisit: canModifyTreatmentPlan ? addVisit : undefined,
    removeVisit: canModifyTreatmentPlan ? tryRemoveVisit : undefined,
    resetVisit: canModifyTreatmentPlan ? resetVisit : undefined,
    moveVisit: canModifyTreatmentPlan ? moveVisit : undefined,
    expandedVisitIndex,
    setExpandedVisitIndex,
    highlightedVisitIndex,
    setHighlightedVisitIndex,
    toggleVisitExpanded,
    shouldScrollToVisitError,
    setShouldScrollToVisitError,
    branches: branchOptions,
    isBranchesLoading: branchesQuery.isFetching,
    dentists: dentistOptions,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    defaultDentistId: resolvedDentistId,
    isDentistRole: isDentist,
    totalCost,
    goBack,
    shouldScrollToNewVisit,
    setShouldScrollToNewVisit,
    unsavedChangesDialog,
    canModifyTreatmentPlan,
    checkVisitConflict,
    createConflictChecker,
    isCheckingConflict: checkConflictMutation.isPending,
    getVisitPaymentStatus,
    getVisitPaidAmount,
    cannotDeleteDialogState,
    closeCannotDeleteDialog
  };
}
