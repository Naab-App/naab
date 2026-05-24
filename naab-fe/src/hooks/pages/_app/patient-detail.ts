import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type { PatientResponse } from '@/lib/convex/data/patients/types';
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
  createPlaceholderPatient,
  mapPatientResponseToPatientData
} from '@/hooks/pages/_app/patient-detail/patient-data';
import { PRESCRIPTIONS_VIEW_REQUIREMENT } from '@/constants/core/prescription-requirements';
import {
  DEFAULT_PATIENT_DETAIL_TAB,
  canAccessPatientDetailTab,
  resolvePatientDetailTabAfterPermissionChange
} from '@/hooks/pages/_app/patient-detail/patient-detail-permissions';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useDialogsStore } from '@/stores/dialogs/store';

export type { PatientData } from '@/hooks/pages/_app/patient-detail/patient-data';

export type { PatientDetailTab } from '@/@types/pages/_app/patient-detail/patient-detail-tab';

interface PatientDetailPropsHook {
  patientData?: PatientResponse | null;
}

export type PatientDetailHook = ReturnType<typeof usePatientDetail>;

export function usePatientDetail(props: PatientDetailPropsHook = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const routeParams = useParams({ from: '/_app/patients_/$patientId' });
  const tab = useSearch({
    from: '/_app/patients_/$patientId',
    select: (s) => s.tab
  });
  const patientId = routeParams.patientId as Id<'patients'>;
  const requestedActiveTab = tab ?? DEFAULT_PATIENT_DETAIL_TAB;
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

  const patientData = patientRecordQuery.data ?? props.patientData ?? null;
  const isPatientReady = patientData !== null && patientData.id === patientId;
  const livePatientAllergies = patientAllergiesResponse.data?.data;

  const patient = useMemo(
    () =>
      patientData
        ? mapPatientResponseToPatientData(patientData, livePatientAllergies)
        : createPlaceholderPatient(patientId),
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
      tabAccessRights: patientDetailAccessFlags,
      setActiveTab: handleSetActiveTab,
      isEditNotesOpen,
      openEditNotesDialog,
      closeEditNotesDialog,
      isFullScreen,
      toggleFullScreen,
      isUploadDialogOpen,
      setIsUploadDialogOpen,
      editPatientDialog
    }),
    [
      activeTab,
      canUpdatePatient,
      canViewPrescriptions,
      closeEditNotesDialog,
      editPatientDialog,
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
