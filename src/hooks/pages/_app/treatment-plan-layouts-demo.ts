import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import { branches as branchesApi } from '@/api/branches';
import { authClient } from '@/lib/auth-client';
import {
  type AddTreatmentPlanFormSchema,
  type Visit,
  type VisitDurationOption,
  createAddTreatmentPlanFormSchema,
  createEmptyVisit
} from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import { type Resolver, useFieldArray, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { usePermissions } from '@/hooks/common';

export type UseTreatmentPlanLayoutsDemoHook = ReturnType<
  typeof useTreatmentPlanLayoutsDemo
>;

// Demo patient data for testing layouts
const DEMO_PATIENT = {
  id: 'demo-patient-id',
  firstName: 'Ahmad',
  lastName: 'Hassan',
  customId: 'P-001',
  photoUrl: null
};

function durationToMinutes(duration: VisitDurationOption): number {
  const map: Record<VisitDurationOption, number> = {
    '15m': 15,
    '30m': 30,
    '45m': 45,
    '1h': 60,
    '2h': 120,
    '3h': 180
  };
  return map[duration];
}

export function useTreatmentPlanLayoutsDemo() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionQuery = authClient.useSession();
  const currentUserId = sessionQuery.data?.user?.id;
  const isEditMode = false; // Demo is always new plan mode
  const [expandedVisitIndex, setExpandedVisitIndex] = useState<number | null>(
    null
  );
  const [selectedVisitIndex, setSelectedVisitIndex] = useState<number>(0);

  const formSchema = useMemo(() => createAddTreatmentPlanFormSchema(t), [t]);

  const form = useForm<AddTreatmentPlanFormSchema>({
    defaultValues: {
      patientId: DEMO_PATIENT.id,
      name: '',
      description: '',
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
    move
  } = useFieldArray({
    control: form.control,
    name: 'visits'
  });

  // Add empty visit for demo
  useEffect(() => {
    if (visits.length === 0) {
      append(createEmptyVisit(), { shouldFocus: false });
      setExpandedVisitIndex(0);
      setSelectedVisitIndex(0);
    }
  }, [visits.length, append]);

  // Actions
  const addVisit = useCallback(() => {
    const newIndex = visits.length;
    append(createEmptyVisit(), { shouldFocus: false });
    setExpandedVisitIndex(newIndex);
    setSelectedVisitIndex(newIndex);
  }, [append, visits.length]);

  const removeVisit = useCallback(
    (index: number) => {
      remove(index);
      if (expandedVisitIndex === index) {
        setExpandedVisitIndex(null);
      } else if (expandedVisitIndex !== null && expandedVisitIndex > index) {
        setExpandedVisitIndex(expandedVisitIndex - 1);
      }
      if (selectedVisitIndex === index) {
        setSelectedVisitIndex(Math.max(0, index - 1));
      } else if (selectedVisitIndex > index) {
        setSelectedVisitIndex(selectedVisitIndex - 1);
      }
    },
    [remove, expandedVisitIndex, selectedVisitIndex]
  );

  const moveVisit = useCallback(
    (fromIndex: number, toIndex: number) => {
      move(fromIndex, toIndex);
      setExpandedVisitIndex(toIndex);
      setSelectedVisitIndex(toIndex);
    },
    [move]
  );

  const toggleVisitExpanded = useCallback((index: number) => {
    setExpandedVisitIndex((prev) => (prev === index ? null : index));
  }, []);

  const selectVisit = useCallback((index: number) => {
    setSelectedVisitIndex(index);
    setExpandedVisitIndex(index);
  }, []);

  const goBack = useCallback(() => {
    navigate({ to: '/demo/treatment-plan-layouts/layout-a' });
  }, [navigate]);

  // Demo submit - just shows a toast
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));
      toast.success(t('treatmentPlanPage.createSuccess'));
      // Reset form for demo
      form.reset();
    } catch {
      toast.error(t('errors.default'));
    } finally {
      setIsSubmitting(false);
    }
  });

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
    patientData: DEMO_PATIENT,
    visits,
    addVisit,
    removeVisit,
    moveVisit,
    expandedVisitIndex,
    toggleVisitExpanded,
    selectedVisitIndex,
    selectVisit,
    branches: branchOptions,
    isBranchesLoading: branchesQuery.isFetching,
    dentists: dentistOptions,
    isDentistsLoading: dentistsSummaryQuery.isFetching,
    defaultDentistId: resolvedDentistId,
    isDentistRole,
    showCreateInvoice: true,
    totalCost,
    goBack
  };
}
