import { useEffect, useMemo, useState } from 'react';

import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { PatientResponse } from '@/api/patients';

export type PatientDetailTab =
  | 'patient-information'
  | 'teeth-diagram'
  | 'visit-history'
  | 'invoices';

const DEFAULT_PATIENT_TAB: PatientDetailTab = 'patient-information';

export interface PatientAllergyItem {
  id: string;
  allergyId: string;
  name: string;
  description: string | null;
  dangerLevel: 'danger' | 'normal';
}

export interface PatientData {
  id: string;
  customId?: string | null;
  firstName: string;
  lastName: string;
  name: string;
  dateOfBirth?: string | null;
  age?: number | null;
  gender?: 'male' | 'female' | 'other' | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  notes?: string | null;
  avatar?: string | null;
  primaryDentistId?: string | null;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
  allergies: PatientAllergyItem[];
  hasDangerAllergy: boolean;
  lateVisitCount: number;
  isOftenLate: boolean;
  linkCode?: string;
  linkToken?: string;
  userId?: string | null;
}

interface UsePatientDetailParams {
  patientData: PatientResponse;
}

export type PatientDetailHook = ReturnType<typeof usePatientDetail>;

export * from './patient-detail/index';

export function usePatientDetail(params: UsePatientDetailParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeParams = useParams({ from: '/_app/patients_/$patientId' });
  const { tab, visitId: visitIdFromSearch } = useSearch({
    from: '/_app/patients_/$patientId'
  });
  const patientId = routeParams.patientId;
  const normalizedTab = tab === 'visit-history' ? 'visit-history' : tab;
  const activeTab = normalizedTab ?? DEFAULT_PATIENT_TAB;
  const initialVisitId = visitIdFromSearch ?? undefined;

  const [isEditNotesOpen, setIsEditNotesOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const patientQuery = api.patients.hooks.useGetPatient(patientId);

  const deletePatientMutation = api.patients.hooks.useDeletePatient({
    onSuccess: () => {
      toast.success(
        t('patientDetail.deleteSuccess', 'Patient deleted successfully')
      );
      navigate({ to: '/patients' });
    },
    onError: () => {
      toast.error(t('errors.default'));
    }
  });

  const handleDeletePatient = () => {
    if (patientId) {
      deletePatientMutation.mutate(patientId);
    }
  };

  const patientData = patientQuery.data ?? params.patientData;

  const patient: PatientData = useMemo(
    () => ({
      id: patientData.id,
      customId: patientData.customId ?? null,
      firstName: patientData.firstName,
      lastName: patientData.lastName,
      name: `${patientData.firstName} ${patientData.lastName}`.trim(),
      dateOfBirth: patientData.dateOfBirth ?? null,
      age: patientData.age ?? null,
      gender: patientData.gender ?? null,
      phone: patientData.phone ?? null,
      email: patientData.email ?? null,
      address: patientData.address ?? null,
      city: patientData.city ?? null,
      state: patientData.state ?? null,
      postalCode: patientData.postalCode ?? null,
      country: patientData.country ?? null,
      notes: patientData.notes ?? null,
      avatar: patientData.photoUrl ?? null,
      primaryDentistId: patientData.primaryDentistId ?? null,
      organizationId: patientData.organizationId,
      createdAt: patientData.createdAt,
      updatedAt: patientData.updatedAt,
      allergies:
        (
          patientData as PatientResponse & {
            allergies?: PatientAllergyItem[];
            hasDangerAllergy?: boolean;
          }
        ).allergies ?? [],
      hasDangerAllergy:
        (patientData as PatientResponse & { hasDangerAllergy?: boolean })
          .hasDangerAllergy ?? false,
      lateVisitCount:
        (patientData as PatientResponse & { lateVisitCount?: number })
          .lateVisitCount ?? 0,
      isOftenLate:
        ((patientData as PatientResponse & { lateVisitCount?: number })
          .lateVisitCount ?? 0) >= 3,
      linkCode: (patientData as PatientResponse & { linkCode?: string })
        .linkCode,
      linkToken: (patientData as PatientResponse & { linkToken?: string })
        .linkToken,
      userId:
        (patientData as PatientResponse & { userId?: string | null }).userId ??
        null
    }),
    [patientData]
  );

  const openEditNotesDialog = () => setIsEditNotesOpen(true);
  const closeEditNotesDialog = () => setIsEditNotesOpen(false);
  const toggleFullScreen = () => setIsFullScreen((prev) => !prev);

  useEffect(() => {
    if (tab || !patientId) {
      return;
    }
    navigate({
      to: '/patients/$patientId',
      params: { patientId },
      search: (prev) => ({ ...prev, tab: DEFAULT_PATIENT_TAB }),
      replace: true
    });
  }, [navigate, patientId, tab]);

  useEffect(() => {
    setIsFullScreen(false);
  }, []);

  const handleSetActiveTab = (nextTab: PatientDetailTab) => {
    if (!patientId || nextTab === activeTab) {
      return;
    }
    setIsFullScreen(false);
    navigate({
      to: '/patients/$patientId',
      params: { patientId },
      search: (prev) => ({ ...prev, tab: nextTab })
    });
  };

  return {
    patientId,
    patient,
    activeTab,
    initialVisitId,
    setActiveTab: handleSetActiveTab,
    isEditNotesOpen,
    openEditNotesDialog,
    closeEditNotesDialog,
    isFullScreen,
    toggleFullScreen,
    deletePatient: handleDeletePatient,
    isDeletingPatient: deletePatientMutation.isPending
  };
}
