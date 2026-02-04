import { useState } from 'react';

import { api } from '@/api';
import {
  DotsThreeVerticalIcon,
  NoteIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { DeletePatientDialog } from './delete-patient-dialog';
import { EditNotesDialog } from './edit-notes-dialog';
import { EditPatientDialog } from './edit-patient-dialog';
import { AvatarUpload, TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { useEditPatientDialog } from '@/hooks/pages/_app/patient-detail/edit-patient-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';

interface PatientHeaderProps {
  patientDetail: PatientDetailHook;
}

export function PatientHeader(props: PatientHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const patientDetail = props.patientDetail;
  const patient = patientDetail.patient;
  const [isDeletePatientOpen, setIsDeletePatientOpen] = useState(false);
  const avatarUpload = usePatientAvatarUpload({
    patientId: patientDetail.patientId,
    currentPhotoUrl: patient?.avatar ?? null
  });
  const editPatientDialog = useEditPatientDialog({
    patientId: patientDetail.patientId,
    patientName: patient?.name ?? '',
    patientPhone: patient?.phone ?? null,
    patientGender: patient?.gender ?? null,
    patientDateOfBirth: patient?.dateOfBirth ?? null
  });
  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const canReadBranches = hasPermission(PERMISSIONS.BRANCHES_READ);
  const dentistsQuery = useQuery({
    ...api.dentists.queryOptions.list(),
    enabled: canReadDentists
  });
  const branchesQuery = useQuery({
    ...api.branches.queryOptions.list(),
    enabled: canReadBranches
  });
  const hasDoctors =
    dentistsQuery.data?.data && dentistsQuery.data.data.length > 0;
  const hasBranches =
    branchesQuery.data?.data && branchesQuery.data.data.length > 0;
  const canCreateTreatmentPlanPermission = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_CREATE
  );
  const canCreateTreatmentPlan =
    hasDoctors && hasBranches && canCreateTreatmentPlanPermission;
  const canEditPatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient = hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const showActionsMenu = canEditPatient || canDeletePatient;

  if (!patient) {
    return null;
  }

  const openDeletePatientDialog = () => setIsDeletePatientOpen(true);
  const closeDeletePatientDialog = () => setIsDeletePatientOpen(false);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <div className="flex items-center gap-3 md:gap-4">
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
        <div className="flex flex-col gap-1 items-start min-w-0">
          <TruncateText
            as="h1"
            className="text-lg md:text-xl font-semibold text-text-primary max-w-[200px] sm:max-w-[280px] md:max-w-[400px]"
          >
            {patient.name}
          </TruncateText>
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
        {canCreateTreatmentPlan ? (
          <Button
            variant="primary"
            size="equal"
            className="sm:w-auto sm:px-4"
            onClick={() => {
              navigate({
                to: '/treatment-plan/$patientId/$treatmentPlanId',
                params: {
                  patientId: patientDetail.patientId,
                  treatmentPlanId: 'new'
                },
                search: {
                  addVisit: false,
                  visitDateTime: undefined,
                  visitDuration: undefined
                }
              });
            }}
          >
            <PlusIcon className="size-5 sm:hidden" weight="bold" />
            <span className="hidden sm:inline">
              {t('patientDetail.createTreatmentPlan')}
            </span>
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger
              render={
                <span className="inline-block">
                  <Button
                    variant="primary"
                    size="equal"
                    className="sm:w-auto sm:px-4"
                    disabled
                  >
                    <PlusIcon className="size-5 sm:hidden" weight="bold" />
                    <span className="hidden sm:inline">
                      {t('patientDetail.createTreatmentPlan')}
                    </span>
                  </Button>
                </span>
              }
            />
            <TooltipPopup variant="error">
              {!canCreateTreatmentPlanPermission
                ? t('errors.permissionDenied')
                : !hasBranches
                  ? t('common.noBranchesTooltip')
                  : t('common.noDoctorsTooltip')}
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
        <EditPatientDialog editPatientDialog={editPatientDialog} />
      </div>
    </div>
  );
}
