import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Id } from '@convex-be/_generated/dataModel';
import type { PatientResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useConnectionStore } from '@/stores/connection';
import { useDialogsStore } from '@/stores/dialogs/store';

export type PatientDetailTab =
  | 'patient-information'
  | 'teeth-diagram'
  | 'visit-history'
  | 'invoices'
  | 'prescriptions';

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
  organizationId: string;
  createdAt: string;
  updatedAt: string;
  allergies: PatientAllergyItem[];
  hasDangerAllergy: boolean;
  availableBalance: number;
  linkCode?: string;
  linkToken?: string;
  userId?: string | null;
}

interface PatientDetailPropsHook {
  patientData?: PatientResponse | null;
}

const EMPTY_PATIENT: PatientData = {
  id: '',
  customId: null,
  fullName: '',
  name: '',
  dateOfBirth: null,
  age: null,
  gender: null,
  email: null,
  phone: null,
  address: null,
  city: null,
  state: null,
  postalCode: null,
  country: null,
  notes: null,
  avatar: null,
  primaryDentistId: null,
  familyId: null,
  organizationId: '',
  createdAt: '',
  updatedAt: '',
  allergies: [],
  hasDangerAllergy: false,
  availableBalance: 0,
  linkCode: undefined,
  linkToken: undefined,
  userId: null
};

export type PatientDetailHook = ReturnType<typeof usePatientDetail>;

export function usePatientDetail(props:PatientDetailPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeParams = useParams({ from: '/_app/patients_/$patientId' });
  const tab = useSearch({
    from: '/_app/patients_/$patientId',
    select: (s) => s.tab
  });
  const patientId = routeParams.patientId as Id<'patients'>;
  const normalizedTab = tab === 'visit-history' ? 'visit-history' : tab;
  const activeTab = normalizedTab ?? DEFAULT_PATIENT_TAB;

  const [isEditNotesOpen, setIsEditNotesOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);

  const activeClinic = useQuery(convexApi.clinics.getActive, {});

  const patientRecord = useQuery(
    convexApi.patients.get,
    patientId ? { patientId } : 'skip'
  );

  const patientAllergiesResponse = useQuery(
    convexApi.patientAllergies.listForPatient,
    patientId && activeClinic?.id
      ? { clinicId: activeClinic.id, patientId }
      : 'skip'
  );

  const deletePatientMutation = useMutation(convexApi.patients.remove);
  const [isDeletingPatient, setIsDeletingPatient] = useState(false);

  const handleDeletePatient = useCallback(async () => {
    if (!patientId) {
      return;
    }
    setIsDeletingPatient(true);
    try {
      await deletePatientMutation({ patientId });
      toast.success(t('patientDetail.deleteSuccess'));
      navigate({ to: '/patients' });
    } catch {
      toast.error(t('errors.default'));
    } finally {
      setIsDeletingPatient(false);
    }
  }, [deletePatientMutation, navigate, patientId, t]);

  const patientData = patientRecord ?? props.patientData ?? null;
  const isPatientReady = Boolean(patientData);
  const livePatientAllergies = patientAllergiesResponse?.data;

  const patient: PatientData = useMemo(
    () =>
      patientData
        ? {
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
            organizationId: patientData.organizationId,
            createdAt: patientData.createdAt,
            updatedAt: patientData.updatedAt,
            allergies:
              livePatientAllergies ??
              (
                patientData as PatientResponse & {
                  allergies?: PatientAllergyItem[];
                }
              ).allergies ??
              [],
            hasDangerAllergy: (
              livePatientAllergies ??
              (
                patientData as PatientResponse & {
                  allergies?: PatientAllergyItem[];
                }
              ).allergies ??
              []
            ).some((allergy) => allergy.dangerLevel === 'danger'),
            availableBalance:
              (patientData as PatientResponse & { availableBalance?: number })
                .availableBalance ?? 0,
            linkCode: (patientData as PatientResponse & { linkCode?: string })
              .linkCode,
            linkToken: (patientData as PatientResponse & { linkToken?: string })
              .linkToken,
            userId:
              (patientData as PatientResponse & { userId?: string | null })
                .userId ?? null
          }
        : {
            ...EMPTY_PATIENT,
            id: patientId
          },
    [livePatientAllergies, patientData, patientId]
  );

  const currentAllergyIds = useMemo(
    () => patient.allergies.map((allergy) => allergy.allergyId),
    [patient.allergies]
  );

  const editPatientDialog = usePatientDialog({
    patient: {
      patientId,
      patientName: patient.name,
      patientPhone: patient.phone ?? null,
      patientGender: patient.gender ?? null,
      patientDateOfBirth: patient.dateOfBirth ?? null,
      currentAllergyIds
    }
  });

  const hasConnectionIssue = useConnectionStore((state) =>
    Boolean(state.issue)
  );
  const isCommandPaletteOpen = useDialogsStore((state) =>
    state.isOpen('commandPalette')
  );
  const isKeyboardShortcutsOpen = useDialogsStore((state) =>
    state.isOpen('keyboardShortcuts')
  );

  useHotkey(
    { key: 'P', ctrl: true, shift: true },
    () => {
      useDialogsStore.getState().close('keyboardShortcuts');
      editPatientDialog.openDialog();
    },
    {
      enabled:
        !hasConnectionIssue &&
        !isCommandPaletteOpen &&
        !isKeyboardShortcutsOpen,
      preventDefault: true,
      ignoreInputs: true
    }
  );

  const openEditNotesDialog = useCallback(() => setIsEditNotesOpen(true), []);
  const closeEditNotesDialog = useCallback(() => setIsEditNotesOpen(false), []);
  const toggleFullScreen = useCallback(
    () => setIsFullScreen((prev) => !prev),
    []
  );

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
        search: (prev) => ({
          ...prev,
          tab: nextTab === DEFAULT_PATIENT_TAB ? undefined : nextTab
        })
      });
    },
    [activeTab, navigate, patientId]
  );

  return {
    patientId,
    patient,
    isPatientReady,
    activeTab,
    setActiveTab: handleSetActiveTab,
    isEditNotesOpen,
    openEditNotesDialog,
    closeEditNotesDialog,
    isFullScreen,
    toggleFullScreen,
    isUploadDialogOpen,
    setIsUploadDialogOpen,
    deletePatient: handleDeletePatient,
    isDeletingPatient,
    editPatientDialog
  };
}
