import { useMemo, useState } from 'react';

import {
  DotsThreeVerticalIcon,
  EnvelopeSimpleIcon,
  NoteIcon,
  PencilSimpleIcon,
  PhoneIcon,
  ShieldWarningIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { DeletePatientDialog } from './delete-patient-dialog';
import { EditNotesDialog } from './edit-notes-dialog';
import { AvatarUpload, TruncateText } from '@/components/common';
import { PatientDialog } from '@/components/pages/_app/patients/patients-table/patient-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { usePatientDialog } from '@/hooks/pages/_app/patients/patient-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';

interface PatientHeaderProps {
  patientDetail: PatientDetailHook;
}

export function PatientHeader(props: PatientHeaderProps) {
  const { t } = useTranslation();
  const patientDetail = props.patientDetail;
  const patient = patientDetail.patient;
  const [isDeletePatientOpen, setIsDeletePatientOpen] = useState(false);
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
  const { hasPermission } = usePermissions();
  const canEditPatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient = hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const showActionsMenu = canEditPatient || canDeletePatient;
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

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <div className="flex items-center gap-3 md:gap-4">
        <div className={patient.hasDangerAllergy ? 'rounded-full ring-2 ring-error ring-offset-2' : ''}>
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
            onError={(error) =>
              handleApiError(error)
            }
          />
        </div>
        <div className="flex flex-col gap-1 items-start min-w-0">
          <div className="flex items-center gap-2">
            <TruncateText
              as="h1"
              className="text-lg md:text-xl font-semibold text-text-primary max-w-[200px] sm:max-w-[280px] md:max-w-[400px]"
            >
              {patient.name}
            </TruncateText>
            {patient.allergies.length > 0 && (
              <Badge
                variant={patient.hasDangerAllergy ? 'destructive' : 'secondary'}
                icon={<ShieldWarningIcon weight="bold" />}
                className="text-xs shrink-0"
              >
                {t('patientAllergies.hasAllergies')}
              </Badge>
            )}
          </div>
          <motion.div
            className="flex items-center gap-2 text-xs md:text-sm text-text-secondary bg-background-surface border border-border-default rounded-lg px-2 md:px-3 py-1 md:py-1.5 cursor-pointer"
            initial="initial"
            whileHover="hover"
            whileTap="tap"
            variants={{
              initial: { scale: 1 },
              hover: { scale: 1.02 },
              tap: { scale: 1.01 }
            }}
            transition={{ type: 'spring', stiffness: 400, damping: 10 }}
            onClick={patientDetail.openEditNotesDialog}
          >
            <div className="relative size-4 overflow-hidden shrink-0">
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                variants={{
                  initial: { y: 0, opacity: 1 },
                  hover: { y: -20, opacity: 0 }
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <NoteIcon className="size-4 text-text-tertiary" />
              </motion.div>
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                variants={{
                  initial: { y: 20, opacity: 0 },
                  hover: { y: 0, opacity: 1 }
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <PencilSimpleIcon className="size-4 text-primary" />
              </motion.div>
            </div>
            <TruncateText className="max-w-[150px] sm:max-w-[280px]">
              {patient.notes || t('patientDetail.noNotes')}
            </TruncateText>
          </motion.div>
        </div>
      </div>
      <div className="flex items-center gap-2 self-end sm:self-auto">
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
      </div>
    </div>
  );
}
