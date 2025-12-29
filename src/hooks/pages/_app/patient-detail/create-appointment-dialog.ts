import { useEffect, useMemo } from 'react';

import { clinics as clinicsApi } from '@/api/clinics';
import { dentists as dentistsApi } from '@/api/dentists';
import { patients as patientsApi, patientsKeys } from '@/api/patients';
import type {
  PatientAppointmentsResponse,
  PatientSummaryListResponse
} from '@/api/patients/types';
import { authClient } from '@/lib/auth-client';
import {
  type CreateAppointmentDialogFormSchema,
  formSchema
} from '@/schemas/pages/_app/patient-detail/create-appointment-dialog';
import {
  type AppointmentEditData,
  type CreateAppointmentDialogOpenOptions,
  type CreateAppointmentDialogPatient,
  useCreateAppointmentDialogStore
} from '@/stores/create-appointment-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { addMinutes, format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

const DEFAULT_DURATION_MINUTES = 30;

type OpenDialogOptions = CreateAppointmentDialogOpenOptions;

interface UseCreateAppointmentDialogOptions {
  defaultPatientId?: string;
  defaultPatient?: CreateAppointmentDialogPatient | null;
}

interface OptimisticAppointmentContext {
  previousQueries: Array<
    [unknown[], PatientAppointmentsResponse | undefined]
  >;
  tempId: string;
}

const buildDateTime = (dateValue: string, timeValue: string) => {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
};

type PatientOption = PatientSummaryListResponse['data'][number];

const getDefaultValues = (
  options?: OpenDialogOptions,
  defaultPatientId?: string,
  defaultDentistId?: string
): CreateAppointmentDialogFormSchema => {
  if (options?.editData) {
    const editData = options.editData;
    const startDate = new Date(editData.startTime);
    const endDate = new Date(editData.endTime);
    return {
      patientId: editData.patientId,
      dentistId: editData.dentistId,
      title: editData.title,
      date: format(startDate, 'yyyy-MM-dd'),
      startTime: format(startDate, 'HH:mm'),
      endTime: format(endDate, 'HH:mm')
    };
  }

  const baseDate = options?.date ? new Date(options.date) : new Date();
  const startDate = new Date(baseDate);

  if (options?.hour !== undefined && options?.minute !== undefined) {
    startDate.setHours(options.hour, options.minute, 0, 0);
  } else {
    const now = new Date();
    const roundedMinutes = now.getMinutes() < 30 ? 30 : 0;
    const roundedHours = now.getHours() + (now.getMinutes() < 30 ? 0 : 1);
    startDate.setHours(roundedHours, roundedMinutes, 0, 0);
  }

  const endDate = addMinutes(startDate, DEFAULT_DURATION_MINUTES);

  return {
    patientId: options?.patientId ?? defaultPatientId ?? '',
    dentistId: defaultDentistId ?? '',
    title: '',
    date: format(baseDate, 'yyyy-MM-dd'),
    startTime: format(startDate, 'HH:mm'),
    endTime: format(endDate, 'HH:mm')
  };
};

export type CreateAppointmentDialogHook = ReturnType<
  typeof useCreateAppointmentDialog
>;

export function useCreateAppointmentDialog(
  options: UseCreateAppointmentDialogOptions
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const sessionQuery = authClient.useSession();
  const isOpen = useCreateAppointmentDialogStore((state) => state.isOpen);
  const openDialog = useCreateAppointmentDialogStore((state) => state.open);
  const closeDialogState = useCreateAppointmentDialogStore(
    (state) => state.close
  );
  const openOptions = useCreateAppointmentDialogStore(
    (state) => state.openOptions
  );
  const isEditMode = useCreateAppointmentDialogStore(
    (state) => state.isEditMode
  );
  const editData = openOptions?.editData ?? null;
  const defaultPatientId =
    options.defaultPatientId ?? options.defaultPatient?.id;

  const currentUserId = sessionQuery.data?.user?.id;

  const dentistsSummaryQuery = dentistsApi.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );

  const clinicMembersQuery = clinicsApi.useListClinicMembers({
    enabled: isOpen
  });

  const createDentistMutation = dentistsApi.useCreateDentist();

  // Build dentist options from both existing dentists and clinic members
  const dentistOptions = useMemo(() => {
    const existingDentists = dentistsSummaryQuery.data?.data ?? [];
    const clinicMembers = (clinicMembersQuery.data as { members?: Array<{ id: string; userId: string; user: { id: string; name: string; image?: string | null } }> })?.members ?? [];
    
    // Create a map of existing dentist userIds for quick lookup
    const existingDentistUserIds = new Set(existingDentists.map((d) => d.userId));
    
    // Start with existing dentists
    const options: Array<{
      id: string;
      userId: string;
      name: string;
      image?: string | null;
      hasDentistProfile: boolean;
    }> = existingDentists.map((dentist) => ({
      id: dentist.id,
      userId: dentist.userId,
      name: dentist.user.name,
      image: dentist.user.image,
      hasDentistProfile: true
    }));
    
    // Add clinic members who don't have dentist profiles yet
    for (const member of clinicMembers) {
      if (!existingDentistUserIds.has(member.userId)) {
        options.push({
          id: `member-${member.userId}`, // Temporary ID for members without dentist profile
          userId: member.userId,
          name: member.user.name,
          image: member.user.image,
          hasDentistProfile: false
        });
      }
    }
    
    return options;
  }, [dentistsSummaryQuery.data?.data, clinicMembersQuery.data]);

  const currentUserDentist = useMemo(() => {
    if (!currentUserId) return null;
    return dentistOptions.find((d) => d.userId === currentUserId) ?? null;
  }, [currentUserId, dentistOptions]);

  const form = useForm<CreateAppointmentDialogFormSchema>({
    defaultValues: getDefaultValues(undefined, defaultPatientId, currentUserDentist?.id),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (!isOpen) return;
    form.reset(getDefaultValues(openOptions ?? undefined, defaultPatientId, currentUserDentist?.id));
  }, [form, isOpen, openOptions, defaultPatientId, currentUserDentist?.id]);

  const selectedPatientId = useWatch({
    control: form.control,
    name: 'patientId'
  });

  const openPatient = useMemo(() => {
    if (
      openOptions?.patient &&
      openOptions.patient.id === selectedPatientId
    ) {
      return openOptions.patient;
    }
    if (
      options.defaultPatient &&
      options.defaultPatient.id === selectedPatientId
    ) {
      return options.defaultPatient;
    }
    return null;
  }, [openOptions?.patient, options.defaultPatient, selectedPatientId]);

  const shouldFetchSelectedPatient = isOpen && !!selectedPatientId;

  const patientsSummaryQuery = patientsApi.useGetPatientsSummary(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );

  const selectedPatientQuery = patientsApi.useGetPatient(
    selectedPatientId ?? '',
    { enabled: shouldFetchSelectedPatient }
  );

  const selectedPatient = useMemo(() => {
    return selectedPatientQuery.data ?? openPatient ?? null;
  }, [openPatient, selectedPatientQuery.data]);

  const patientOptions = useMemo<PatientOption[]>(() => {
    const summary = patientsSummaryQuery.data?.data ?? [];
    const seeded: PatientOption[] = [];

    const addPatient = (patient?: CreateAppointmentDialogPatient | null) => {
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

    addPatient(openOptions?.patient ?? null);
    addPatient(options.defaultPatient ?? null);
    addPatient(
      selectedPatientQuery.data
        ? {
            id: selectedPatientQuery.data.id,
            firstName: selectedPatientQuery.data.firstName,
            lastName: selectedPatientQuery.data.lastName,
            customId: selectedPatientQuery.data.customId ?? null,
            photoUrl: selectedPatientQuery.data.photoUrl ?? null
          }
        : null
    );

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
        firstName: t('patientDetail.createAppointmentDialog.loadingPatient'),
        lastName: '',
        customId: null,
        photoUrl: null
      });
    }

    return combined;
  }, [
    openOptions?.patient,
    options.defaultPatient,
    patientsSummaryQuery.data,
    selectedPatientId,
    selectedPatientQuery.data,
    t
  ]);

  const createAppointmentMutation = patientsApi.useCreatePatientAppointment({
    onMutate: async (variables) => {
      const tempId = `temp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const optimisticAppointment: PatientAppointmentsResponse['data'][number] = {
        id: tempId,
        patientId: variables.patientId,
        dentistId: variables.dentistId,
        organizationId: selectedPatient?.organizationId ?? '',
        startTime: variables.startTime ?? nowIso,
        endTime: variables.endTime ?? nowIso,
        status: variables.status ?? 'scheduled',
        notes: variables.notes ?? null,
        createdAt: nowIso,
        updatedAt: nowIso
      };

      const baseKey = patientsKeys.appointmentLists();
      await queryClient.cancelQueries({ queryKey: baseKey });

      const previousQueries =
        queryClient.getQueriesData<PatientAppointmentsResponse>({
          queryKey: baseKey
        });

      previousQueries.forEach(([queryKey, data]) => {
        const patientId = queryKey[baseKey.length];
        if (patientId !== variables.patientId || !data) return;
        queryClient.setQueryData<PatientAppointmentsResponse>(queryKey, {
          ...data,
          data: [optimisticAppointment, ...data.data],
          meta: data.meta
            ? { ...data.meta, total: data.meta.total + 1 }
            : data.meta
        });
      });

      return { previousQueries, tempId } satisfies OptimisticAppointmentContext;
    },
    onError: (_error, _variables, context) => {
      if (!context?.previousQueries) return;
      context.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
    },
    onSuccess: (data, _variables, context) => {
      if (context?.tempId) {
        const baseKey = patientsKeys.appointmentLists();
        queryClient.setQueriesData<PatientAppointmentsResponse>(
          { queryKey: baseKey },
          (old) => {
            if (!old) return old;
            const nextData = old.data.map((item) =>
              item.id === context.tempId ? data : item
            );
            return nextData === old.data ? old : { ...old, data: nextData };
          }
        );
      }

      closeDialogState();
      form.reset(getDefaultValues(undefined, defaultPatientId, currentUserDentist?.id));
    }
  });

  const updateAppointmentMutation = patientsApi.useUpdatePatientAppointment({
    onSuccess: () => {
      closeDialogState();
      form.reset(getDefaultValues(undefined, defaultPatientId, currentUserDentist?.id));
    }
  });

  const closeDialog = () => {
    closeDialogState();
    form.reset(getDefaultValues(undefined, defaultPatientId, currentUserDentist?.id));
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedPatient) {
      toast.error(
        t('patientDetail.createAppointmentDialog.validation.patientRequired')
      );
      return;
    }

    try {
      const startDate = buildDateTime(values.date, values.startTime);
      const endDate = buildDateTime(values.date, values.endTime);

      // Find the selected dentist option
      const selectedDentistOption = dentistOptions.find(
        (d) => d.id === values.dentistId
      );

      let dentistId = values.dentistId;

      // If the selected option doesn't have a dentist profile, create one first
      if (selectedDentistOption && !selectedDentistOption.hasDentistProfile) {
        const newDentist = await createDentistMutation.mutateAsync({
          userId: selectedDentistOption.userId
        });
        dentistId = newDentist.id;
      }

      if (isEditMode && editData) {
        await updateAppointmentMutation.mutateAsync({
          appointmentId: editData.id,
          body: {
            dentistId,
            startTime: startDate.toISOString(),
            endTime: endDate.toISOString(),
            notes: values.title.trim()
          }
        });
      } else {
        await createAppointmentMutation.mutateAsync({
          patientId: values.patientId,
          dentistId,
          startTime: startDate.toISOString(),
          endTime: endDate.toISOString(),
          status: 'scheduled',
          notes: values.title.trim()
        });
      }
    } catch (error) {
      handleApiError(error);
    }
  });

  return {
    isOpen,
    isEditMode,
    editData,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    patients: patientOptions,
    dentists: dentistOptions,
    isPatientsLoading: patientsSummaryQuery.isFetching,
    isDentistsLoading: dentistsSummaryQuery.isFetching || clinicMembersQuery.isFetching,
    isPatientLoading:
      shouldFetchSelectedPatient &&
      selectedPatientQuery.isFetching &&
      !openPatient,
    hasPatientSelected: !!selectedPatientId,
    isSubmitting: createAppointmentMutation.isPending || createDentistMutation.isPending || updateAppointmentMutation.isPending
  };
}
