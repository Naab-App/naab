import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { api } from '@/api';
import { subscriptionsKeys } from '@/api/subscriptions/keys';
import type { SubscriptionUsageResponse } from '@/api/subscriptions/types';
import type { PatientPunctualityResponse } from '@/api/visits/types';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { BadgeStackItem } from '@/hooks/common/badge-stack';
import { useBadgeStack } from '@/hooks/common/badge-stack';
import { prefetchImageSrc } from '@/hooks/common/use-cached-image-src';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { handleApiError } from '@/utils/common/handle-api-error';

type ContactAction = 'call' | 'email' | null;

export type PatientHeaderHook = ReturnType<typeof usePatientHeader>;

interface UsePatientHeaderOptions {
  patientDetail: PatientDetailHook;
}

export function usePatientHeader(options: UsePatientHeaderOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isDeletePatientOpen, setIsDeletePatientOpen] = useState(false);
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);
  const [isAddToFamilyOpen, setIsAddToFamilyOpen] = useState(false);
  const [addToFamilyOpenNonce, setAddToFamilyOpenNonce] = useState(0);
  const [isPhoneCopied, setIsPhoneCopied] = useState(false);
  const prefetchedQrTokenRef = useRef<string | null>(null);
  const phoneCallPointerTypeRef = useRef<string | null>(null);
  const phoneCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const patient = options.patientDetail.patient;
  const patientId = options.patientDetail.patientId;

  const punctualityQuery = api.visits.hooks.useGetPatientPunctuality(
    patientId,
    { enabled: !!patientId }
  );
  const punctuality = punctualityQuery.data as
    | PatientPunctualityResponse
    | undefined;
  const lateVisits =
    punctuality?.lateVisits ?? punctuality?.data?.lateVisits ?? 0;
  const isOftenLate = lateVisits >= 3;

  const regenerateLinkMutation = api.patients.hooks.useRegenerateLink({
    onSuccess: () => {
      toast.success(t('patientDetail.linkCode.regenerateSuccess'));
    },
    onError: (error) => handleApiError(error)
  });

  const { hasPermission, hasAnyPermission } = usePermissions();
  const canCreateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE
  ]);
  const canEditPatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient = hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const canUploadAttachments = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canManageFamily = hasPermission(PERMISSIONS.FAMILIES_UPDATE);
  const showActionsMenu = canEditPatient || canDeletePatient || canManageFamily;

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
    patientId: options.patientDetail.patientId,
    currentPhotoUrl: patient?.avatar ?? null
  });

  const currentAllergyIds = useMemo(
    () => patient?.allergies.map((allergy) => allergy.allergyId) ?? [],
    [patient?.allergies]
  );

  const editPatientDialog = usePatientDialog({
    patient: {
      patientId: options.patientDetail.patientId,
      patientName: patient?.name ?? '',
      patientPhone: patient?.phone ?? null,
      patientGender: patient?.gender ?? null,
      patientDentitionType: patient?.dentitionType ?? 'adult',
      currentAllergyIds
    }
  });

  const sendSmsDialog = useSendSmsDialog();
  const patientPhone = patient?.phone?.trim() ?? '';
  const patientEmail = patient?.email?.trim() ?? '';
  const hasPhone = Boolean(patientPhone);
  const hasEmail = Boolean(patientEmail);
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

  const handlePhoneCallPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    phoneCallPointerTypeRef.current = event.pointerType;
  };

  const handlePhoneCallPointerCancel = () => {
    phoneCallPointerTypeRef.current = null;
  };

  const handlePhoneCallClick = () => {
    if (contactAction !== 'call' || !patientPhone) {
      return;
    }

    const pointerType = phoneCallPointerTypeRef.current;
    phoneCallPointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${patientPhone}`;

      return;
    }

    void navigator.clipboard.writeText(patientPhone);
    toast.success(t('patientDetail.phoneCopied'));
    setIsPhoneCopied(true);
    if (phoneCopiedTimeoutRef.current) {
      clearTimeout(phoneCopiedTimeoutRef.current);
    }
    phoneCopiedTimeoutRef.current = setTimeout(() => {
      setIsPhoneCopied(false);
    }, COPY_FEEDBACK_MS);
  };

  const handleContactAction = () => {
    if (contactAction === 'email') {
      window.location.href = `mailto:${patientEmail}`;
    }
  };

  const handleOpenSendSmsDialog = () => {
    if (!hasPhone || !patient) {
      return;
    }

    sendSmsDialog.open({
      patientId: options.patientDetail.patientId,
      patientName: patient.name,
      patientPhone
    });
  };

  const handleSendVisitReminder = () => {
    if (!hasPhone || !patient) {
      return;
    }

    const reminderMessage = t('patientDetail.visitReminderTemplate');

    sendSmsDialog.open({
      patientId: options.patientDetail.patientId,
      patientName: patient.name,
      patientPhone,
      defaultMessage: reminderMessage
    });
  };

  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );

  const handleOpenCreateVisit = useCallback(() => {
    if (!canCreateVisit) {
      toast.error(
        t(
          'patientDetail.createVisitDialog.noPermissionToast',
          "You don't have permission to create visits."
        )
      );

      return;
    }

    const cachedUsage = queryClient.getQueryData<SubscriptionUsageResponse>(
      subscriptionsKeys.usage()
    );

    if (cachedUsage) {
      const visitUsage = cachedUsage.visits;
      if (visitUsage && !visitUsage.unlimited && visitUsage.remaining <= 0) {
        toast.error(
          t('subscriptionLimits.visits', {
            used: visitUsage.used,
            limit: visitUsage.limit
          })
        );

        return;
      }
    }

    setPendingAddVisit(options.patientDetail.patientId);
    options.patientDetail.setActiveTab('teeth-diagram');
  }, [
    canCreateVisit,
    options.patientDetail,
    queryClient,
    setPendingAddVisit,
    t
  ]);

  const openDeletePatientDialog = () => setIsDeletePatientOpen(true);
  const closeDeletePatientDialog = () => setIsDeletePatientOpen(false);
  const openUploadDialog = useCallback(() => {
    if (!canUploadAttachments) return;
    options.patientDetail.setIsUploadDialogOpen(true);
  }, [canUploadAttachments, options.patientDetail]);
  const openQrDialog = () => setIsQrDialogOpen(true);
  const openAddToFamilyDialog = () => {
    setAddToFamilyOpenNonce((n) => n + 1);
    setIsAddToFamilyOpen(true);
  };
  const closeAddToFamilyDialog = () => setIsAddToFamilyOpen(false);
  const canAddToFamily = canManageFamily && !patient?.familyId;

  const prefetchQrDialog = useCallback(async () => {
    const patientId = options.patientDetail.patientId;
    if (!patientId) {
      return;
    }

    let linkToken = patient?.linkToken?.trim() ?? '';

    if (!linkToken) {
      try {
        const patientData = await queryClient.ensureQueryData(
          api.patients.queryOptions.detail(patientId)
        );
        linkToken = patientData.linkToken?.trim() ?? '';
      } catch {
        return;
      }
    }

    if (!linkToken || prefetchedQrTokenRef.current === linkToken) {
      return;
    }
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(linkToken)}`;

    void prefetchImageSrc(qrCodeUrl);
    prefetchedQrTokenRef.current = linkToken;
  }, [options.patientDetail.patientId, patient?.linkToken, queryClient]);

  const handleQrDialogOpenChange = (open: boolean) => {
    setIsQrDialogOpen(open);
  };

  const handleCopyLinkCode = () => {
    if (patient?.linkCode) {
      navigator.clipboard.writeText(patient.linkCode);
      toast.success(t('patientDetail.linkCode.copied'));
    }
  };

  const handleRegenerateLink = () => {
    regenerateLinkMutation.mutate(options.patientDetail.patientId);
  };

  return {
    patient,
    patientDetail: options.patientDetail,
    badgeStack,
    avatarUpload,
    regenerateLinkMutation,
    editPatientDialog,
    canCreateVisit,
    canEditPatient,
    canDeletePatient,
    canUploadAttachments,
    canManageFamily,
    showActionsMenu,
    contactAction,
    patientPhone,
    patientEmail,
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
    handleSendVisitReminder,
    handleCopyLinkCode,
    handleRegenerateLink,
    isAddToFamilyOpen,
    addToFamilyOpenNonce,
    canAddToFamily,
    openAddToFamilyDialog,
    closeAddToFamilyDialog
  };
}
