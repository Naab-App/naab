import { useMemo, useState } from 'react';

import {
  ArrowsClockwiseIcon,
  CopyIcon,
  DotsThreeVerticalIcon,
  EnvelopeSimpleIcon,
  LinkIcon,
  NoteIcon,
  PencilSimpleIcon,
  PhoneIcon,
  QrCodeIcon,
  TrashIcon,
  FileArrowUpIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { AvatarUpload, TruncateText } from '@/components/common';
import { PatientDialog } from '@/components/pages/_app/patients/patients-table/patient-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { BadgeStackItem } from '@/hooks/common';
import { useBadgeStack, usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { cn } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';

import { DeletePatientDialog } from './delete-patient-dialog';
import { EditNotesDialog } from './edit-notes-dialog';
import { UploadAttachmentsDialog } from './tab-patient-information';

interface PatientHeaderProps {
  patientDetail: PatientDetailHook;
}

export function PatientHeader(props: PatientHeaderProps) {
  const { t } = useTranslation();
  const patientDetail = props.patientDetail;
  const patient = patientDetail.patient;
  const [isDeletePatientOpen, setIsDeletePatientOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isQrDialogOpen, setIsQrDialogOpen] = useState(false);
  const regenerateLinkMutation = api.patients.hooks.useRegenerateLink({
    onSuccess: () => {
      toast.success(t('patientDetail.linkCode.regenerateSuccess'));
    },
    onError: (error) => handleApiError(error)
  });
  const { hasPermission } = usePermissions();
  const canEditPatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient = hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const canUploadAttachments = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const showActionsMenu = canEditPatient || canDeletePatient;
  const badgeItems = useMemo((): BadgeStackItem[] => {
    const items: BadgeStackItem[] = [];
    if ((patient?.allergies.length ?? 0) > 0) {
      items.push({
        key: 'allergies',
        variant: patient?.hasDangerAllergy ? 'destructive' : 'secondary',
        label: t('patientAllergies.hasAllergies')
      });
    }
    if (patient?.isOftenLate) {
      items.push({
        key: 'often-late',
        variant: 'warning',
        label: t('patientDetail.badges.oftenLate')
      });
    }
    return items;
  }, [
    patient?.allergies.length,
    patient?.hasDangerAllergy,
    patient?.isOftenLate,
    t
  ]);
  const badgeStack = useBadgeStack({ items: badgeItems });
  const avatarUpload = usePatientAvatarUpload({
    patientId: patientDetail.patientId,
    currentPhotoUrl: patient?.avatar ?? null
  });
  const currentAllergyIds = useMemo(
    () => patient?.allergies.map((a) => a.allergyId) ?? [],
    [patient?.allergies]
  );
  const editPatientDialog = usePatientDialog({
    patient: {
      patientId: patientDetail.patientId,
      patientName: patient?.name ?? '',
      patientPhone: patient?.phone ?? null,
      patientGender: patient?.gender ?? null,
      patientDateOfBirth: patient?.dateOfBirth ?? null,
      currentAllergyIds
    }
  });
  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId: patientDetail.patientId,
    isOpen: isUploadDialogOpen,
    setOpen: setIsUploadDialogOpen,
    canUpload: canUploadAttachments
  });
  const hasPhone = Boolean(patient?.phone?.trim());
  const hasEmail = Boolean(patient?.email?.trim());
  const contactAction = hasPhone ? 'call' : hasEmail ? 'email' : null;

  if (!patient) {
    return null;
  }

  const handleContactAction = () => {
    if (contactAction === 'call') {
      window.location.href = `tel:${patient.phone}`;
    } else if (contactAction === 'email') {
      window.location.href = `mailto:${patient.email}`;
    }
  };

  const openDeletePatientDialog = () => setIsDeletePatientOpen(true);
  const closeDeletePatientDialog = () => setIsDeletePatientOpen(false);

  const handleCopyLinkCode = () => {
    if (patient.linkCode) {
      navigator.clipboard.writeText(patient.linkCode);
      toast.success(t('patientDetail.linkCode.copied'));
    }
  };

  const handleRegenerateLink = () => {
    regenerateLinkMutation.mutate(patientDetail.patientId);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <div className="flex items-center gap-3 md:gap-4">
        <div className="relative">
          <div
            className={
              patient.hasDangerAllergy
                ? 'rounded-full ring-2 ring-error ring-offset-2'
                : ''
            }
          >
            <AvatarUpload
              name={patient.name}
              imageUrl={patient.avatar}
              avatarClassName="size-14 md:size-18"
              initialsClassName="text-xl md:text-2xl font-semibold text-primary"
              actionLabel={t('patientDetail.avatar.changePhoto')}
              accept={avatarUpload.accept}
              disabled={avatarUpload.isDeleting}
              isUploading={avatarUpload.isUploading}
              isDeleting={avatarUpload.isDeleting}
              onValidate={avatarUpload.validateFile}
              onUpload={avatarUpload.uploadAvatar}
              onDelete={avatarUpload.deleteAvatar}
              onError={(error) => handleApiError(error)}
            />
          </div>
          {badgeStack.total > 0 && badgeStack.activeBadge && (
            <motion.div
              className={cn(
                'absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md',
                badgeStack.hasMultiple &&
                  'cursor-pointer focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2'
              )}
              whileTap={badgeStack.hasMultiple ? { scale: 0.95 } : undefined}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              onClick={
                badgeStack.hasMultiple
                  ? (e) => {
                      e.stopPropagation();
                      badgeStack.cycle();
                    }
                  : undefined
              }
              onKeyDown={
                badgeStack.hasMultiple ? badgeStack.handleKeyDown : undefined
              }
              role={badgeStack.hasMultiple ? 'button' : undefined}
              tabIndex={badgeStack.hasMultiple ? 0 : undefined}
              aria-label={
                badgeStack.hasMultiple
                  ? t('patientDetail.badges.cycleBadges')
                  : undefined
              }
            >
              <div className="relative">
                {badgeStack.hasMultiple && badgeStack.nextBadge && (
                  <motion.div
                    className="absolute left-1/2 -translate-x-1/2 top-0 pointer-events-none"
                    animate={{ y: 5, scale: 0.92, opacity: 0.5 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    style={{ zIndex: 0 }}
                  >
                    <Badge
                      variant={badgeStack.nextBadge.variant}
                      className="text-[10px] leading-tight px-1.5 py-0.5 whitespace-nowrap transition-colors duration-300"
                    >
                      <span className="invisible">
                        {badgeStack.nextBadge.label}
                      </span>
                    </Badge>
                  </motion.div>
                )}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={badgeStack.activeBadge.key}
                    initial={{ y: 6, opacity: 0, scale: 0.88, rotate: 1 }}
                    animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ y: -6, opacity: 0, scale: 1.05, rotate: -2 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                    style={{ zIndex: 1, position: 'relative' }}
                  >
                    <Badge
                      variant={badgeStack.activeBadge.variant}
                      className="text-[10px] leading-tight px-1.5 py-0.5 whitespace-nowrap"
                    >
                      {badgeStack.activeBadge.label}
                    </Badge>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </div>
        <div className="flex flex-col gap-1 items-start min-w-0">
          <TruncateText
            as="h1"
            className="text-lg md:text-xl font-semibold text-text-primary max-w-[200px] sm:max-w-[280px] md:max-w-[400px]"
          >
            {patient.name}
          </TruncateText>
          <motion.div
            className="flex items-center gap-2 text-xs md:text-sm text-text-secondary bg-background-surface border border-border-default rounded-lg px-2 md:px-3 py-1 md:py-1.5 cursor-pointer"
            initial="idle"
            whileHover="hover"
            whileTap="tap"
            variants={{
              idle: { scale: 1 },
              hover: { scale: 1.02 },
              tap: { scale: 0.98 }
            }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={patientDetail.openEditNotesDialog}
          >
            <motion.div className="relative size-4 overflow-hidden shrink-0">
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                variants={{
                  idle: { y: 0, opacity: 1 },
                  hover: { y: -16, opacity: 0 }
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 28 }}
              >
                <NoteIcon className="size-4 text-text-tertiary" />
              </motion.div>
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                variants={{
                  idle: { y: 16, opacity: 0, rotate: 10 },
                  hover: { y: 0, opacity: 1, rotate: 0 }
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              >
                <PencilSimpleIcon className="size-4 text-primary" />
              </motion.div>
            </motion.div>
            <TruncateText className="max-w-[150px] sm:max-w-[280px]">
              {patient.notes || t('patientDetail.noNotes')}
            </TruncateText>
          </motion.div>
        </div>
      </div>
      <div className="flex items-center gap-2 self-end sm:self-auto">
        {/* {patient.linkCode && (
          <div className="flex items-center gap-1.5">
            <Badge
              variant={patient.userId ? 'default' : 'secondary'}
              className="gap-1"
            >
              <LinkIcon className="size-3.5" weight="bold" />
              {patient.userId
                ? t('patientDetail.linkCode.linked')
                : t('patientDetail.linkCode.unlinked')}
            </Badge>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="equal"
                    className="h-8 w-auto px-2 gap-1.5 text-xs font-mono"
                    onClick={handleCopyLinkCode}
                  />
                }
              >
                <CopyIcon className="size-3.5" />
                {patient.linkCode}
              </TooltipTrigger>
              <TooltipPopup>
                {t('patientDetail.linkCode.copyTooltip')}
              </TooltipPopup>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="equal"
                    onClick={() => setIsQrDialogOpen(true)}
                  />
                }
              >
                <QrCodeIcon className="size-4" weight="duotone" />
              </TooltipTrigger>
              <TooltipPopup>{t('patientDetail.linkCode.showQr')}</TooltipPopup>
            </Tooltip>
            {canEditPatient && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="equal"
                      onClick={handleRegenerateLink}
                      disabled={regenerateLinkMutation.isPending}
                    />
                  }
                >
                  <ArrowsClockwiseIcon
                    className={`size-4 ${regenerateLinkMutation.isPending ? 'animate-spin' : ''}`}
                    weight="bold"
                  />
                </TooltipTrigger>
                <TooltipPopup>
                  {t('patientDetail.linkCode.regenerate')}
                </TooltipPopup>
              </Tooltip>
            )}
          </div>
        )} */}
        {contactAction && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="equal"
                  className="sm:w-auto sm:px-3"
                  onClick={handleContactAction}
                />
              }
            >
              {contactAction === 'call' ? (
                <>
                  <PhoneIcon className="size-5" weight="duotone" />
                  <span className="hidden sm:inline">
                    {t('patientDetail.callAction')}
                  </span>
                </>
              ) : (
                <>
                  <EnvelopeSimpleIcon className="size-5" weight="duotone" />
                  <span className="hidden sm:inline">
                    {t('patientDetail.emailAction')}
                  </span>
                </>
              )}
            </TooltipTrigger>
            <TooltipPopup>
              <span dir="ltr">
                {contactAction === 'call' ? patient.phone : patient.email}
              </span>
            </TooltipPopup>
          </Tooltip>
        )}
        {canUploadAttachments && (
          <Button
            variant="outline"
            size="equal"
            className="sm:w-auto sm:px-3"
            onClick={() => setIsUploadDialogOpen(true)}
          >
            <FileArrowUpIcon className="size-5" weight="duotone" />
            <span className="hidden sm:inline">
              {t('patientDetail.uploadFilesAction')}
            </span>
          </Button>
        )}
        {showActionsMenu && (
          <Menu>
            <MenuTrigger render={<Button variant="outline" size="equal" />}>
              <DotsThreeVerticalIcon className="size-5" />
            </MenuTrigger>
            <MenuPopup align="end" className="w-48">
              {canEditPatient && (
                <MenuItem
                  className="cursor-pointer"
                  onClick={editPatientDialog.openDialog}
                >
                  <PencilSimpleIcon className="size-4" />
                  {t('patientDetail.edit')}
                </MenuItem>
              )}
              {canDeletePatient && (
                <MenuItem
                  className="cursor-pointer text-error"
                  variant="destructive"
                  disabled={patientDetail.isDeletingPatient}
                  onClick={openDeletePatientDialog}
                >
                  <TrashIcon className="size-4" />
                  {t('patientDetail.delete')}
                </MenuItem>
              )}
            </MenuPopup>
          </Menu>
        )}
      </div>
      <div className="absolute">
        <DeletePatientDialog
          isOpen={isDeletePatientOpen}
          onClose={closeDeletePatientDialog}
          onConfirm={patientDetail.deletePatient}
          patientName={patient.name}
          isDeleting={patientDetail.isDeletingPatient}
        />
        <EditNotesDialog
          isOpen={patientDetail.isEditNotesOpen}
          onClose={patientDetail.closeEditNotesDialog}
          patientId={patientDetail.patientId}
          currentNotes={patient.notes ?? ''}
        />
        <PatientDialog patientDialog={editPatientDialog} />
        {canUploadAttachments && (
          <UploadAttachmentsDialog
            uploadAttachmentsDialog={uploadAttachmentsDialog}
          />
        )}
        {patient.linkToken && (
          <Dialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>{t('patientDetail.linkCode.qrTitle')}</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col items-center gap-4 py-4">
                <div className="bg-white p-4 rounded-xl">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(patient.linkToken)}`}
                    alt="QR Code"
                    className="size-48"
                  />
                </div>
                <p className="text-sm text-text-secondary text-center">
                  {t('patientDetail.linkCode.qrDescription')}
                </p>
                <div className="flex items-center gap-2">
                  <code className="bg-background-surface border border-border-default px-3 py-1.5 rounded-md text-sm font-mono">
                    {patient.linkCode}
                  </code>
                  <Button
                    variant="outline"
                    size="equal"
                    onClick={handleCopyLinkCode}
                  >
                    <CopyIcon className="size-4" />
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
