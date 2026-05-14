import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import type { PatientAllergyItem } from '@/lib/convex/data/allergies/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type {
  PatientFamilySummary,
  PatientResponse
} from '@/lib/convex/data/patients/types';
import type { Id } from '@convex-be/_generated/dataModel';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { useHasConnectionIssue } from '@/hooks/core/online-status';
import {
  DEFAULT_PATIENT_DETAIL_TAB,
  PRESCRIPTIONS_VIEW_REQUIREMENT,
  canAccessPatientDetailTab,
  resolvePatientDetailTabAfterPermissionChange
} from '@/hooks/pages/_app/patient-detail/patient-detail-permissions';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useDialogsStore } from '@/stores/dialogs/store';

export type PatientDetailTab =
  | 'patient-information'
  | 'teeth-diagram'
  | 'visit-history'
  | 'invoices'
  | 'prescriptions';

export interface PatientData {
  id: string;
  customId?: string | null;
  fullName: string;
  name: string;
  dateOfBirth?: string | null;
  age?: number | null;
  gender?: 'male' | 'female' | 'other' | null;
  isChild: boolean;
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
  family?: PatientFamilySummary | null;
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
  isChild: false,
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
  family: null,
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

export function usePatientDetail(props: PatientDetailPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeParams = useParams({ from: '/_app/patients_/$patientId' });
  const tab = useSearch({
    from: '/_app/patients_/$patientId',
    select: (s) => s.tab
  });
  const patientId = routeParams.patientId as Id<'patients'>;
  const normalizedTab = tab === 'visit-history' ? 'visit-history' : tab;
  const requestedActiveTab = normalizedTab ?? DEFAULT_PATIENT_DETAIL_TAB;
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const canViewInvoices =
    permissions.isPermissionsReady &&
    permissions.canAccess(INVOICES_VIEW_REQUIREMENT);
  const canViewPrescriptions =
    permissions.isPermissionsReady &&
    permissions.canAccess(PRESCRIPTIONS_VIEW_REQUIREMENT);
  const canUpdatePatient =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const patientDetailAccessFlags = useMemo(
    () => ({
      canViewInvoices,
      canViewPrescriptions,
      canViewClinical: visitsTreatmentPlansPermissions.canView
    }),
    [
      canViewInvoices,
      visitsTreatmentPlansPermissions.canView,
      canViewPrescriptions
    ]
  );
  const activeTab = permissions.isPermissionsReady
    ? resolvePatientDetailTabAfterPermissionChange(
        requestedActiveTab,
        patientDetailAccessFlags
      )
    : requestedActiveTab;

  const [isEditNotesOpen, setIsEditNotesOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;

  const patientRecordQuery = patientsHooks.useGetPatient(patientId, {
    enabled: !!patientId
  });

  const patientAllergiesResponse = allergiesHooks.useGetPatientAllergies(
    patientId,
    {
      enabled: !!patientId && !!activeClinic?.id
    }
  );

  const deletePatientMutation = patientsHooks.useDeletePatient();
  const deletePatient = deletePatientMutation.mutateAsync;

  const handleDeletePatient = useCallback(() => {
    if (!patientId) {
      return;
    }
    if (permissions.isPermissionsReady && !canDeletePatient) {
      toast.error(t('errors.permissionDenied'));

      return;
    }
    void deletePatient(patientId)
      .then(() => {
        toast.success(t('patientDetail.deleteSuccess'));
      })
      .catch(() => {
        toast.error(t('errors.default'));
      });
    void navigate({ to: '/patients' });
  }, [
    canDeletePatient,
    deletePatient,
    navigate,
    patientId,
    permissions.isPermissionsReady,
    t
  ]);

  const patientData = patientRecordQuery.data ?? props.patientData ?? null;
  const isPatientReady = !!patientData;
  const livePatientAllergies = patientAllergiesResponse.data?.data;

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
            isChild: patientData.isChild ?? false,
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
            family: patientData.family ?? null,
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

  const hasConnectionIssue = useHasConnectionIssue();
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
        canUpdatePatient &&
        !isCommandPaletteOpen &&
        !isKeyboardShortcutsOpen,
      preventDefault: true,
      ignoreInputs: true
    }
  );

  const openEditNotesDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canUpdatePatient) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    setIsEditNotesOpen(true);
  }, [canUpdatePatient, permissions.isPermissionsReady, t]);
  const closeEditNotesDialog = useCallback(() => setIsEditNotesOpen(false), []);
  const toggleFullScreen = useCallback(
    () => setIsFullScreen((prev) => !prev),
    []
  );

  useEffect(() => {
    setIsFullScreen(false);
  }, []);

  useEffect(() => {
    if (
      isEditNotesOpen &&
      permissions.isPermissionsReady &&
      !canUpdatePatient
    ) {
      closeEditNotesDialog();
      toast.error(t('patients.patientDialog.editPermissionLostToast'));
    }
  }, [
    canUpdatePatient,
    closeEditNotesDialog,
    isEditNotesOpen,
    permissions.isPermissionsReady,
    t
  ]);

  useEffect(() => {
    if (!permissions.isPermissionsReady || requestedActiveTab === activeTab) {
      return;
    }

    toast.error(t('errors.permissionDenied'));
    navigate({
      to: '/patients/$patientId',
      params: { patientId },
      search: (prev) => ({
        ...prev,
        tab: undefined
      }),
      replace: true
    });
  }, [
    activeTab,
    navigate,
    patientId,
    permissions.isPermissionsReady,
    requestedActiveTab,
    t
  ]);

  const handleSetActiveTab = useCallback(
    (nextTab: PatientDetailTab) => {
      if (!patientId || nextTab === activeTab) {
        return;
      }
      if (
        permissions.isPermissionsReady &&
        !canAccessPatientDetailTab(nextTab, patientDetailAccessFlags)
      ) {
        toast.error(t('errors.permissionDenied'));

        return;
      }
      setIsFullScreen(false);
      navigate({
        to: '/patients/$patientId',
        params: { patientId },
        search: (prev) => ({
          ...prev,
          tab: nextTab === DEFAULT_PATIENT_DETAIL_TAB ? undefined : nextTab
        })
      });
    },
    [
      activeTab,
      navigate,
      patientDetailAccessFlags,
      patientId,
      permissions.isPermissionsReady,
      t
    ]
  );

  return useMemo(
    () => ({
      patientId,
      patient,
      isPatientReady,
      activeTab,
      canViewPrescriptions,
      canUpdatePatient,
      canDeletePatient,
      tabAccessRights: patientDetailAccessFlags,
      setActiveTab: handleSetActiveTab,
      isEditNotesOpen,
      openEditNotesDialog,
      closeEditNotesDialog,
      isFullScreen,
      toggleFullScreen,
      isUploadDialogOpen,
      setIsUploadDialogOpen,
      deletePatient: handleDeletePatient,
      isDeletingPatient: deletePatientMutation.isPending,
      editPatientDialog
    }),
    [
      activeTab,
      canDeletePatient,
      canUpdatePatient,
      canViewPrescriptions,
      closeEditNotesDialog,
      deletePatientMutation.isPending,
      editPatientDialog,
      handleDeletePatient,
      handleSetActiveTab,
      isEditNotesOpen,
      isFullScreen,
      isPatientReady,
      isUploadDialogOpen,
      openEditNotesDialog,
      patient,
      patientDetailAccessFlags,
      patientId,
      toggleFullScreen
    ]
  );
}
