import { useCallback, useMemo } from 'react';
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
import { buildPatientHeaderBadgeItems } from '@/hooks/pages/_app/patient-detail/patient-header/build-patient-header-badge-items';
import { buildPatientHeaderPriorityActions } from '@/hooks/pages/_app/patient-detail/patient-header/build-priority-actions';
import { usePatientHeaderFamilyDialog } from '@/hooks/pages/_app/patient-detail/patient-header/use-patient-header-family-dialog';
import { usePatientHeaderPhoneContact } from '@/hooks/pages/_app/patient-detail/patient-header/use-patient-header-phone-contact';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@naab/shared/phone';

export type PatientHeaderHook = ReturnType<typeof usePatientHeader>;

interface PatientHeaderPropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientHeader(props: PatientHeaderPropsHook) {
  const { t } = useTranslation();

  const patient = props.patientDetail.patient;
  const patientId = props.patientDetail.patientId;
  const setActiveTab = props.patientDetail.setActiveTab;
  const setIsUploadDialogOpen = props.patientDetail.setIsUploadDialogOpen;

  const punctualityQuery = visitsHooks.useGetPatientPunctuality(patientId);
  const lateVisits = punctualityQuery.data?.lateVisits ?? 0;

  const updatePatientMutation = patientsHooks.useUpdatePatient();
  const updatePatient = updatePatientMutation.mutateAsync;

  const badgeItems = useMemo(
    () =>
      buildPatientHeaderBadgeItems({
        allergyCount: patient?.allergies.length ?? 0,
        hasDangerAllergy: patient?.hasDangerAllergy ?? false,
        lateVisits,
        t
      }),
    [lateVisits, patient?.allergies.length, patient?.hasDangerAllergy, t]
  );
  const badgeStack = useBadgeStack({ items: badgeItems });

  const avatarUpload = usePatientAvatarUpload({
    patientId: props.patientDetail.patientId
  });

  const editPatientDialog = props.patientDetail.editPatientDialog;

  const sendSmsDialog = useSendSmsDialog();
  const openSendSmsDialog = sendSmsDialog.open;
  const patientPhoneRaw = patient?.phone?.trim() ?? '';
  const patientPhoneFormatted = patientPhoneRaw
    ? formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw)
    : '';
  const patientEmail = patient?.email?.trim() ?? '';

  const phoneContact = usePatientHeaderPhoneContact({
    patientPhoneRaw,
    patientPhoneFormatted,
    patientEmail
  });

  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const canManageFamily =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
  const canUploadAttachments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENT_ATTACHMENTS_CREATE);

  const familyDialog = usePatientHeaderFamilyDialog({
    canManageFamily,
    isPermissionsReady: permissions.isPermissionsReady
  });

  const preferredDentistIdForVisitCreation =
    patient?.primaryDentistId ?? permissions.dentistId ?? null;

  const canCreateVisit =
    permissions.isPermissionsReady &&
    visitsTreatmentPlansPermissions.canView &&
    !!preferredDentistIdForVisitCreation &&
    visitsTreatmentPlansPermissions.canCreateEditForDentist(
      preferredDentistIdForVisitCreation
    );

  const priorityActions = useMemo(
    () =>
      buildPatientHeaderPriorityActions({
        canCreateVisit,
        contactAction: phoneContact.contactAction,
        canUploadAttachments
      }),
    [canCreateVisit, canUploadAttachments, phoneContact.contactAction]
  );

  const handleOpenSendSmsDialog = useCallback(() => {
    if (!patient) {
      return;
    }

    openSendSmsDialog({
      patientId: props.patientDetail.patientId,
      patientName: patient.name,
      patientPhone: phoneContact.patientPhone,
      patientPhoneRaw
    });
  }, [
    openSendSmsDialog,
    patient,
    patientPhoneRaw,
    phoneContact.patientPhone,
    props.patientDetail.patientId
  ]);

  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );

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
      showActionsMenu: true,
      contactAction: phoneContact.contactAction,
      patientPhone: phoneContact.patientPhone,
      patientEmail: phoneContact.patientEmail,
      phoneActionLabel: phoneContact.phoneActionLabel,
      hasPhone: phoneContact.hasPhone,
      isPhoneCopied: phoneContact.isPhoneCopied,
      handlePhoneCallPointerDown: phoneContact.handlePhoneCallPointerDown,
      handlePhoneCallPointerCancel: phoneContact.handlePhoneCallPointerCancel,
      handlePhoneCallClick: phoneContact.handlePhoneCallClick,
      openUploadDialog,
      priorityActions,
      handleOpenCreateVisit,
      handleContactAction: phoneContact.handleContactAction,
      handleOpenSendSmsDialog,
      handleToggleDentitionDefault,
      isAddToFamilyOpen: familyDialog.isAddToFamilyOpen,
      canAddToFamily,
      openAddToFamilyDialog: familyDialog.openAddToFamilyDialog,
      closeAddToFamilyDialog: familyDialog.closeAddToFamilyDialog
    }),
    [
      avatarUpload,
      badgeStack,
      canAddToFamily,
      canCreateVisit,
      canManageFamily,
      canUploadAttachments,
      editPatientDialog,
      familyDialog.closeAddToFamilyDialog,
      familyDialog.isAddToFamilyOpen,
      familyDialog.openAddToFamilyDialog,
      handleOpenCreateVisit,
      handleOpenSendSmsDialog,
      handleToggleDentitionDefault,
      openUploadDialog,
      patient,
      phoneContact.contactAction,
      phoneContact.handleContactAction,
      phoneContact.handlePhoneCallClick,
      phoneContact.handlePhoneCallPointerCancel,
      phoneContact.handlePhoneCallPointerDown,
      phoneContact.hasPhone,
      phoneContact.isPhoneCopied,
      phoneContact.patientEmail,
      phoneContact.patientPhone,
      phoneContact.phoneActionLabel,
      priorityActions,
      props.patientDetail
    ]
  );
}
