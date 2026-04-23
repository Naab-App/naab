import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/lib/common/normalize-israel-palestine-phone';
import { api as convexApi, type PatientPunctualityResponse } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import type { BadgeStackItem } from '@/hooks/common/badge-stack';
import { useBadgeStack } from '@/hooks/common/badge-stack';
import { prefetchImageSrc } from '@/hooks/common/cached-image-src';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { useSendSmsDialog } from '@/stores/dialogs/selectors';
import { usePendingAddVisitStore } from '@/stores/pending-add-visit';
import { handleApiError } from '@/utils/common/handle-api-error';

type ContactAction = 'call' | 'email' | null;

export type PatientHeaderHook = ReturnType<typeof usePatientHeader>;

interface PatientHeaderPropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientHeader(props:PatientHeaderPropsHook) {
  const { t } = useTranslation();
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

  const patient = props.patientDetail.patient;
  const patientId = props.patientDetail.patientId;
  const authedQuerySkip = useConvexAuthedQuerySkip();

  const activeClinicData = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );

  const punctualityData = useQuery(
    convexApi.visits.getPatientPunctuality,
    patientId && activeClinicData?.id && !authedQuerySkip
      ? { clinicId: activeClinicData.id, patientId }
      : 'skip'
  );
  const punctuality = punctualityData as PatientPunctualityResponse | undefined;
  const lateVisits =
    punctuality?.lateVisits ?? punctuality?.data?.lateVisits ?? 0;
  const isOftenLate = lateVisits >= 3;

  const regenerateLinkMutation = useMutation(convexApi.patients.regenerateLink);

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
  const patientPhoneRaw = patient?.phone?.trim() ?? '';
  const patientPhone = patientPhoneRaw
    ? formatIsraelPalestinePhoneForLocalListDisplay(patientPhoneRaw)
    : '';
  const patientEmail = patient?.email?.trim() ?? '';
  const hasPhone = Boolean(patientPhoneRaw);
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
    if (contactAction !== 'call' || !patientPhoneRaw) {
      return;
    }

    const pointerType = phoneCallPointerTypeRef.current;
    phoneCallPointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${patientPhoneRaw}`;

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
      patientId: props.patientDetail.patientId,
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
      patientId: props.patientDetail.patientId,
      patientName: patient.name,
      patientPhone,
      defaultMessage: reminderMessage
    });
  };

  const setPendingAddVisit = usePendingAddVisitStore(
    (state) => state.setPending
  );

  const handleOpenCreateVisit = useCallback(() => {
    setPendingAddVisit(props.patientDetail.patientId);
    props.patientDetail.setActiveTab('teeth-diagram');
  }, [props.patientDetail, setPendingAddVisit]);

  const openDeletePatientDialog = () => setIsDeletePatientOpen(true);
  const closeDeletePatientDialog = () => setIsDeletePatientOpen(false);
  const openUploadDialog = useCallback(() => {
    props.patientDetail.setIsUploadDialogOpen(true);
  }, [props.patientDetail]);
  const openQrDialog = () => setIsQrDialogOpen(true);
  const openAddToFamilyDialog = () => {
    setAddToFamilyOpenNonce((n) => n + 1);
    setIsAddToFamilyOpen(true);
  };
  const closeAddToFamilyDialog = () => setIsAddToFamilyOpen(false);
  const canAddToFamily = !patient?.familyId;

  const prefetchQrDialog = useCallback(async () => {
    const patientId = props.patientDetail.patientId;
    if (!patientId) {
      return;
    }

    let linkToken = patient?.linkToken?.trim() ?? '';

    if (!linkToken) {
      try {
        const patientData = convexClient
          ? await convexClient.query(
              convexApi.patients.get,
              castConvexArgs<FunctionArgs<typeof convexApi.patients.get>>({
                patientId
              })
            )
          : null;
        linkToken = patientData?.linkToken?.trim() ?? '';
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
  }, [props.patientDetail.patientId, patient?.linkToken]);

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
    void (async () => {
      try {
        await regenerateLinkMutation({ patientId: props.patientDetail.patientId });
        toast.success(t('patientDetail.linkCode.regenerateSuccess'));
      } catch (error) {
        handleApiError(error);
      }
    })();
  };

  return {
    patient,
    patientDetail: props.patientDetail,
    badgeStack,
    avatarUpload,
    regenerateLinkMutation,
    editPatientDialog,
    canCreateVisit: true,
    canEditPatient: true,
    canDeletePatient: true,
    canUploadAttachments: true,
    canManageFamily: true,
    showActionsMenu: true,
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
