import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useBadgeStack } from '@/hooks/common/badge-stack';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { usePatientHeaderContact } from '@/hooks/pages/_app/patient-detail/patient-header-contact';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import {
  buildPatientHeaderBadgeItems,
  isPatientOftenLate,
  resolvePatientLateVisitCount
} from '@/utils/pages/_app/patient-detail/patient-header-badges';

export type PatientHeaderHook = ReturnType<typeof usePatientHeader>;

interface PatientHeaderPropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientHeader(props: PatientHeaderPropsHook) {
  const { t } = useTranslation();
  const [isAddToFamilyOpen, setIsAddToFamilyOpen] = useState(false);
  const manageFamilyPermissionToastShownRef = useRef(false);

  const patient = props.patientDetail.patient;
  const patientId = props.patientDetail.patientId;
  const setActiveTab = props.patientDetail.setActiveTab;
  const setIsUploadDialogOpen = props.patientDetail.setIsUploadDialogOpen;

  const punctualityQuery = visitsHooks.useGetPatientPunctuality(patientId);
  const punctuality = punctualityQuery.data;
  const lateVisitCount = resolvePatientLateVisitCount(
    punctuality?.lateVisits,
    punctuality?.data?.lateVisits
  );
  const isOftenLate = isPatientOftenLate(lateVisitCount);

  const updatePatientMutation = patientsHooks.useUpdatePatient();
  const updatePatient = updatePatientMutation.mutateAsync;

  const badgeItems = useMemo(
    () =>
      buildPatientHeaderBadgeItems({
        patient,
        isOftenLate,
        t
      }),
    [isOftenLate, patient, t]
  );
  const badgeStack = useBadgeStack({ items: badgeItems });

  const avatarUpload = usePatientAvatarUpload({
    patientId: props.patientDetail.patientId
  });

  const editPatientDialog = props.patientDetail.editPatientDialog;
  const contact = usePatientHeaderContact({
    phoneRaw: patient?.phone,
    emailRaw: patient?.email
  });

  const sendSmsDialog = useSendSmsDialog();
  const openSendSmsDialog = sendSmsDialog.open;
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const canManageFamily =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
  const canUploadAttachments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_CREATE);

  const preferredDentistIdForVisitCreation =
    patient?.primaryDentistId ?? permissions.dentistId ?? null;

  const canCreateVisit =
    permissions.isPermissionsReady &&
    visitsTreatmentPlansPermissions.canView &&
    !!preferredDentistIdForVisitCreation &&
    visitsTreatmentPlansPermissions.canCreateEditForDentist(
      preferredDentistIdForVisitCreation
    );

  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );

  const handleOpenSendSmsDialog = useCallback(() => {
    if (!patient) {
      return;
    }

    openSendSmsDialog({
      patientId: props.patientDetail.patientId,
      patientName: patient.name,
      patientPhone: contact.patientPhone,
      patientPhoneRaw: contact.patientPhoneRaw
    });
  }, [
    contact.patientPhone,
    contact.patientPhoneRaw,
    openSendSmsDialog,
    patient,
    props.patientDetail.patientId
  ]);

  const handleOpenCreateVisit = useCallback(() => {
    setPendingAddVisit(patientId);
    setActiveTab('teeth-diagram');
  }, [patientId, setActiveTab, setPendingAddVisit]);

  const openUploadDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canUploadAttachments) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    setIsUploadDialogOpen(true);
  }, [
    canUploadAttachments,
    permissions.isPermissionsReady,
    setIsUploadDialogOpen,
    t
  ]);
  const openAddToFamilyDialog = useCallback(
    () => setIsAddToFamilyOpen(true),
    []
  );
  const closeAddToFamilyDialog = useCallback(
    () => setIsAddToFamilyOpen(false),
    []
  );
  const canAddToFamily = !patient?.familyId;

  const handleToggleDentitionDefault = useCallback(() => {
    if (!patient) {
      return;
    }
    if (!props.patientDetail.canUpdatePatient) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    const nextIsChild = !patient.isChild;
    void (async () => {
      try {
        await updatePatient({
          patientId: props.patientDetail.patientId,
          body: { isChild: nextIsChild }
        });
        toast.success(
          t(
            nextIsChild
              ? 'patientDetail.dentitionDefault.updatedToChild'
              : 'patientDetail.dentitionDefault.updatedToAdult'
          )
        );
      } catch (error) {
        handleError(error);
      }
    })();
  }, [
    patient,
    props.patientDetail.canUpdatePatient,
    props.patientDetail.patientId,
    t,
    updatePatient
  ]);

  useEffect(() => {
    if (!isAddToFamilyOpen) {
      manageFamilyPermissionToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (canManageFamily) {
      manageFamilyPermissionToastShownRef.current = false;

      return;
    }
    closeAddToFamilyDialog();
    if (!manageFamilyPermissionToastShownRef.current) {
      manageFamilyPermissionToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    canManageFamily,
    closeAddToFamilyDialog,
    isAddToFamilyOpen,
    permissions.isPermissionsReady,
    t
  ]);

  return useMemo(
    () => ({
      patient,
      patientDetail: props.patientDetail,
      badgeStack,
      avatarUpload,
      editPatientDialog,
      canCreateVisit,
      canEditPatient: props.patientDetail.canUpdatePatient,
      canUploadAttachments,
      canManageFamily,
      contactAction: contact.contactAction,
      patientPhone: contact.patientPhone,
      patientEmail: contact.patientEmail,
      phoneActionLabel: contact.phoneActionLabel,
      hasPhone: contact.hasPhone,
      isPhoneCopied: contact.isPhoneCopied,
      handlePhoneCallPointerDown: contact.handlePhoneCallPointerDown,
      handlePhoneCallPointerCancel: contact.handlePhoneCallPointerCancel,
      handlePhoneCallClick: contact.handlePhoneCallClick,
      openUploadDialog,
      handleOpenCreateVisit,
      handleContactAction: contact.handleContactAction,
      handleOpenSendSmsDialog,
      handleToggleDentitionDefault,
      isAddToFamilyOpen,
      canAddToFamily,
      openAddToFamilyDialog,
      closeAddToFamilyDialog
    }),
    [
      avatarUpload,
      badgeStack,
      canAddToFamily,
      canCreateVisit,
      canManageFamily,
      canUploadAttachments,
      closeAddToFamilyDialog,
      contact,
      editPatientDialog,
      handleOpenCreateVisit,
      handleOpenSendSmsDialog,
      handleToggleDentitionDefault,
      openAddToFamilyDialog,
      openUploadDialog,
      patient,
      props.patientDetail
    ]
  );
}
