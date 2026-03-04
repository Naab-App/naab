import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import type { PatientResponse } from '@/api/patients/types';
import {
  useNavigate,
  useParams,
  useRouter,
  useSearch
} from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type PatientDetailTab =
  | 'patient-information'
  | 'teeth-diagram'
  | 'visit-history'
  | 'invoices'
  | 'prescriptions';

const DEFAULT_PATIENT_TAB: PatientDetailTab = 'patient-information';
const PATIENT_DETAIL_TABS: PatientDetailTab[] = [
  'patient-information',
  'teeth-diagram',
  'visit-history',
  'invoices',
  'prescriptions'
];

function isPatientDetailTab(value: string): value is PatientDetailTab {
  return PATIENT_DETAIL_TABS.includes(value as PatientDetailTab);
}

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
  fullName: string;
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
  familyId?: string | null;
  dentitionType: 'adult' | 'child';
  organizationId: string;
  createdAt: string;
  updatedAt: string;
  allergies: PatientAllergyItem[];
  hasDangerAllergy: boolean;
  lateVisitCount: number;
  isOftenLate: boolean;
  availableBalance: number;
  linkCode?: string;
  linkToken?: string;
  userId?: string | null;
}

interface UsePatientDetailParams {
  patientData: PatientResponse;
}

export type PatientDetailHook = ReturnType<typeof usePatientDetail>;

export function usePatientDetail(params: UsePatientDetailParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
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
      toast.success(t('patientDetail.deleteSuccess'));
      navigate({ to: '/patients' });
    },
    onError: () => {
      toast.error(t('errors.default'));
    }
  });

  const handleDeletePatient = useCallback(() => {
    if (patientId) {
      deletePatientMutation.mutate(patientId);
    }
  }, [deletePatientMutation, patientId]);

  const patientData = patientQuery.data ?? params.patientData;

  useEffect(() => {
    // #region agent log
    fetch('http://127.0.0.1:7318/ingest/2ffa0043-8385-4c24-af3a-ecacc3fa03e1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Debug-Session-Id': '9a37d6'
      },
      body: JSON.stringify({
        sessionId: '9a37d6',
        runId: 'investigation-1',
        hypothesisId: 'H4',
        location: 'hooks/pages/_app/patient-detail.ts:patientDataSource',
        message: 'patient detail data source and balances',
        data: {
          hasQueryData: Boolean(patientQuery.data),
          source: patientQuery.data ? 'query' : 'loader-fallback',
          patientId: patientData.id,
          availableBalance:
            (
              patientData as PatientResponse & {
                availableBalance?: number;
              }
            ).availableBalance ?? null,
          totalUnpaid:
            (
              patientData as PatientResponse & {
                totalUnpaid?: number;
              }
            ).totalUnpaid ?? null,
          totalPaid:
            (patientData as PatientResponse & { totalPaid?: number })
              .totalPaid ?? null,
          totalInvoiced:
            (
              patientData as PatientResponse & {
                totalInvoiced?: number;
              }
            ).totalInvoiced ?? null
        },
        timestamp: Date.now()
      })
    }).catch(() => {});
    // #endregion
  }, [patientData, patientQuery.data]);

  const patient: PatientData = useMemo(
    () => ({
      id: patientData.id,
      customId: patientData.customId ?? null,
      fullName: patientData.fullName,
      name: patientData.fullName,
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
      familyId:
        (patientData as PatientResponse & { familyId?: string | null })
          .familyId ?? null,
      dentitionType:
        ((patientData as PatientResponse & { dentitionType?: string })
          .dentitionType as 'adult' | 'child') ?? 'adult',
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
      availableBalance:
        (patientData as PatientResponse & { availableBalance?: number })
          .availableBalance ?? 0,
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

  const openEditNotesDialog = useCallback(() => setIsEditNotesOpen(true), []);
  const closeEditNotesDialog = useCallback(() => setIsEditNotesOpen(false), []);
  const toggleFullScreen = useCallback(
    () => setIsFullScreen((prev) => !prev),
    []
  );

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

  const handleSetActiveTab = useCallback(
    (nextTab: PatientDetailTab) => {
      if (!patientId || nextTab === activeTab) {
        return;
      }
      setIsFullScreen(false);
      navigate({
        to: '/patients/$patientId',
        params: { patientId },
        search: (prev) => ({ ...prev, tab: nextTab })
      });
    },
    [activeTab, navigate, patientId]
  );
  const prefetchTab = useCallback(
    async (tabToPrefetch: string) => {
      if (
        !patientId ||
        !isPatientDetailTab(tabToPrefetch) ||
        tabToPrefetch === activeTab
      ) {
        return;
      }
      await router.preloadRoute({
        to: '/patients/$patientId',
        params: { patientId },
        search: (prev) => ({
          ...prev,
          tab: tabToPrefetch
        })
      });
    },
    [activeTab, patientId, router]
  );

  return {
    patientId,
    patient,
    activeTab,
    initialVisitId,
    setActiveTab: handleSetActiveTab,
    prefetchTab,
    isEditNotesOpen,
    openEditNotesDialog,
    closeEditNotesDialog,
    isFullScreen,
    toggleFullScreen,
    deletePatient: handleDeletePatient,
    isDeletingPatient: deletePatientMutation.isPending
  };
}
