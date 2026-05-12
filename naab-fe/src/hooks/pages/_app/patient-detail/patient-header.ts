import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import {
  hooks as patientsHooks,
  toPatientRequestArgs
} from '@/lib/convex/data/patients';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { handleAppError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { BadgeStackItem } from '@/hooks/common/badge-stack';
import { useBadgeStack } from '@/hooks/common/badge-stack';
import { prefetchImageSrc } from '@/hooks/common/cached-image-src';
import { usePermissions } from '@/hooks/common/permissions';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { writeClipboardText } from '@/utils/common/clipboard';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';
import { scheduleAfterFirstPaint } from '@/utils/common/schedule-after-first-paint';
import { getPatientQrCodeUrl } from '@/utils/pages/patient-qr-code';

type ContactAction = 'call' | 'email' | null;

export type PatientHeaderHook = ReturnType<typeof usePatientHeader>;

interface PatientHeaderPropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientHeader(props: PatientHeaderPropsHook) {
  const { t } = useTranslation();
  const [isDeletePatientOpen, setIsDeletePatientOpen] = useState(false);
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);
  const [isAddToFamilyOpen, setIsAddToFamilyOpen] = useState(false);
  const [isPhoneCopied, setIsPhoneCopied] = useState(false);
  const prefetchedQrTokenRef = useRef<string | null>(null);
  const phoneCallPointerTypeRef = useRef<string | null>(null);
  const phoneCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const patient = props.patientDetail.patient;
  const patientId = props.patientDetail.patientId;
  const setActiveTab = props.patientDetail.setActiveTab;
  const setIsUploadDialogOpen = props.patientDetail.setIsUploadDialogOpen;

  const punctualityQuery = visitsHooks.useGetPatientPunctuality(patientId);
  const punctuality = punctualityQuery.data;
  const lateVisits =
    punctuality?.lateVisits ?? punctuality?.data?.lateVisits ?? 0;
  const isOftenLate = lateVisits >= 3;

  const regenerateLinkMutation = patientsHooks.useRegenerateLink();
  const updatePatientMutation = patientsHooks.useUpdatePatient();
  const regenerateLink = regenerateLinkMutation.mutateAsync;
  const updatePatient = updatePatientMutation.mutateAsync;

  const badgeItems = useMemo((): BadgeStackItem[] => {
    const items: BadgeStackItem[] = [];

    if ((patient?.allergies.length ?? 0) > 0) {
      items.push({
        key: 'allergies',
        variant: patient?.hasDangerAllergy ? 'destructive' : 'secondary',
        label: t('patientAllergies.hasAllergies')
      });
    }

    if (isOftenLate) {
      items.push({
        key: 'often-late',
        variant: 'warning',
        label: t('patientDetail.badges.oftenLate')
      });
    }

    return items;
  }, [patient?.allergies.length, patient?.hasDangerAllergy, isOftenLate, t]);

  const badgeStack = useBadgeStack({ items: badgeItems });

  const avatarUpload = usePatientAvatarUpload({
    patientId: props.patientDetail.patientId,
    currentPhotoUrl: patient?.avatar ?? null
  });

  const editPatientDialog = props.patientDetail.editPatientDialog;

  const sendSmsDialog = useSendSmsDialog();
  const openSendSmsDialog = sendSmsDialog.open;
  const patientPhoneRaw = patient?.phone?.trim() ?? '';
  const patientPhone = patientPhoneRaw
    ? formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw)
    : '';
  const patientEmail = patient?.email?.trim() ?? '';
  const hasPhone = !!patientPhoneRaw;
  const hasEmail = !!patientEmail;
  const touchScreen = useTouchScreen();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const phoneActionLabel = touchScreen.hasTouchCapability
    ? t('patientDetail.callAction')
    : t('patientDetail.copyNumberAction');

  const canManageFamily =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
  const canUploadAttachments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const manageFamilyPermissionToastShownRef = useRef(false);

  const preferredDentistIdForVisitCreation =
    patient?.primaryDentistId ?? permissions.dentistId ?? null;

  const canCreateVisit =
    permissions.isPermissionsReady &&
    visitsTreatmentPlansPermissions.canView &&
    !!preferredDentistIdForVisitCreation &&
    visitsTreatmentPlansPermissions.canCreateEditForDentist(
      preferredDentistIdForVisitCreation
    );
  const contactAction: ContactAction = hasPhone
    ? 'call'
    : hasEmail
      ? 'email'
      : null;

  useEffect(() => {
    return () => {
      if (phoneCopiedTimeoutRef.current) {
        clearTimeout(phoneCopiedTimeoutRef.current);
      }
    };
  }, []);

  const handlePhoneCallPointerDown = useCallback((event: ReactPointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    phoneCallPointerTypeRef.current = event.pointerType;
  }, []);

  const handlePhoneCallPointerCancel = useCallback(() => {
    phoneCallPointerTypeRef.current = null;
  }, []);

  const handlePhoneCallClick = useCallback(() => {
    if (contactAction !== 'call' || !patientPhoneRaw) {
      return;
    }

    const pointerType = phoneCallPointerTypeRef.current;
    phoneCallPointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${patientPhoneRaw}`;

      return;
    }

    void writeClipboardText(patientPhone).then((didCopy) => {
      if (!didCopy) return;
      toast.success(t('patientDetail.phoneCopied'));
      setIsPhoneCopied(true);
      if (phoneCopiedTimeoutRef.current) {
        clearTimeout(phoneCopiedTimeoutRef.current);
      }
      phoneCopiedTimeoutRef.current = setTimeout(() => {
        setIsPhoneCopied(false);
      }, COPY_FEEDBACK_MS);
    });
  }, [contactAction, patientPhone, patientPhoneRaw, t]);

  const handleContactAction = useCallback(() => {
    if (contactAction === 'email') {
      window.location.href = `mailto:${patientEmail}`;
    }
  }, [contactAction, patientEmail]);

  const handleOpenSendSmsDialog = useCallback(() => {
    if (!patient) {
      return;
    }

    openSendSmsDialog({
      patientId: props.patientDetail.patientId,
      patientName: patient.name,
      patientPhone,
      patientPhoneRaw
    });
  }, [
    patient,
    patientPhone,
    patientPhoneRaw,
    props.patientDetail.patientId,
    openSendSmsDialog
  ]);

  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );

  const handleOpenCreateVisit = useCallback(() => {
    setPendingAddVisit(patientId);
    setActiveTab('teeth-diagram');
  }, [patientId, setActiveTab, setPendingAddVisit]);

  const openDeletePatientDialog = useCallback(
    () => setIsDeletePatientOpen(true),
    []
  );
  const closeDeletePatientDialog = useCallback(
    () => setIsDeletePatientOpen(false),
    []
  );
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
  const openQrDialog = useCallback(() => {
    const qrCodeUrl = getPatientQrCodeUrl(patient?.linkToken);

    if (qrCodeUrl) {
      void prefetchImageSrc(qrCodeUrl).catch(() => undefined);
    }

    setIsQrDialogOpen(true);
  }, [patient?.linkToken]);
  const openAddToFamilyDialog = useCallback(
    () => setIsAddToFamilyOpen(true),
    []
  );
  const closeAddToFamilyDialog = useCallback(
    () => setIsAddToFamilyOpen(false),
    []
  );
  const canAddToFamily = !patient?.familyId;

  const prefetchQrDialog = useCallback(async () => {
    const patientId = props.patientDetail.patientId;
    if (!patientId) {
      return;
    }

    let linkToken = patient?.linkToken?.trim() ?? '';

    if (!linkToken) {
      try {
        if (!convexClient) {
          return;
        }

        const patientData = await convexClient.query(
          convexApi.patients.get,
          toPatientRequestArgs(patientId)
        );
        linkToken = patientData?.linkToken?.trim() ?? '';
      } catch {
        return;
      }
    }

    if (!linkToken || prefetchedQrTokenRef.current === linkToken) {
      return;
    }
    const qrCodeUrl = getPatientQrCodeUrl(linkToken);

    if (!qrCodeUrl) {
      return;
    }

    void prefetchImageSrc(qrCodeUrl).catch(() => undefined);
    prefetchedQrTokenRef.current = linkToken;
  }, [props.patientDetail.patientId, patient?.linkToken]);

  useEffect(() => {
    const linkToken = patient?.linkToken?.trim();
    const qrCodeUrl = getPatientQrCodeUrl(linkToken);

    if (!linkToken || !qrCodeUrl) {
      return undefined;
    }

    return scheduleAfterFirstPaint(() => {
      prefetchedQrTokenRef.current = linkToken;
      void prefetchImageSrc(qrCodeUrl).catch(() => undefined);
    });
  }, [patient?.linkToken]);

  const handleQrDialogOpenChange = useCallback((open: boolean) => {
    setIsQrDialogOpen(open);
  }, []);

  const handleCopyLinkCode = useCallback(() => {
    if (patient?.linkCode) {
      void writeClipboardText(patient.linkCode).then((didCopy) => {
        if (didCopy) {
          toast.success(t('patientDetail.linkCode.copied'));
        }
      });
    }
  }, [patient?.linkCode, t]);

  const handleRegenerateLink = useCallback(() => {
    void (async () => {
      try {
        await regenerateLink(props.patientDetail.patientId);
        toast.success(t('patientDetail.linkCode.regenerateSuccess'));
      } catch (error) {
        handleAppError(error);
      }
    })();
  }, [props.patientDetail.patientId, regenerateLink, t]);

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
        handleAppError(error);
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
      canDeletePatient: props.patientDetail.canDeletePatient,
      canUploadAttachments,
      canManageFamily,
      showActionsMenu: true,
      contactAction,
      patientPhone,
      patientEmail,
      phoneActionLabel,
      hasPhone,
      isPhoneCopied,
      handlePhoneCallPointerDown,
      handlePhoneCallPointerCancel,
      handlePhoneCallClick,
      isDeletePatientOpen,
      isQrDialogOpen,
      openDeletePatientDialog,
      closeDeletePatientDialog,
      openUploadDialog,
      openQrDialog,
      prefetchQrDialog,
      handleQrDialogOpenChange,
      handleOpenCreateVisit,
      handleContactAction,
      handleOpenSendSmsDialog,
      handleCopyLinkCode,
      handleRegenerateLink,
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
      closeDeletePatientDialog,
      contactAction,
      editPatientDialog,
      handleContactAction,
      handleCopyLinkCode,
      handleOpenCreateVisit,
      handleOpenSendSmsDialog,
      handlePhoneCallClick,
      handlePhoneCallPointerCancel,
      handlePhoneCallPointerDown,
      handleQrDialogOpenChange,
      handleRegenerateLink,
      handleToggleDentitionDefault,
      hasPhone,
      isAddToFamilyOpen,
      isDeletePatientOpen,
      isPhoneCopied,
      isQrDialogOpen,
      openAddToFamilyDialog,
      openDeletePatientDialog,
      openQrDialog,
      openUploadDialog,
      patient,
      patientEmail,
      patientPhone,
      phoneActionLabel,
      prefetchQrDialog,
      props.patientDetail
    ]
  );
}
