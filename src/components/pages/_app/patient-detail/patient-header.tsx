import { useState } from 'react';

import { branchesListQueryOptions } from '@/api/branches';
import { dentistsListQueryOptions } from '@/api/dentists';
import {
  DotsThreeVerticalIcon,
  NoteIcon,
  PencilSimpleIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { DeletePatientDialog } from './delete-patient-dialog';
import { EditNotesDialog } from './edit-notes-dialog';
import { EditPatientDialog } from './edit-patient-dialog';
import { AddTreatmentPlanDialog } from './treatment-plans';
import { AvatarUpload } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { Tooltip, TooltipPopup, TooltipTrigger } from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAddTreatmentPlanDialog } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import { usePatientAvatarUpload } from '@/hooks/pages/_app/patient-detail/avatar-upload';
import { useEditPatientDialog } from '@/hooks/pages/_app/patient-detail/edit-patient-dialog';
import { useCreateAppointmentDialogStore } from '@/stores/create-appointment-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';

interface PatientHeaderProps {
  patientDetail: PatientDetailHook;
}

interface PatientHeaderComponentProps {
  props: PatientHeaderProps;
}

export function PatientHeader(props: PatientHeaderComponentProps) {
  const headerProps = props.props;
  const { t } = useTranslation();
  const patient = headerProps.patientDetail.patient;
  const openCreateAppointmentDialog = useCreateAppointmentDialogStore(
    (state) => state.open
  );
  const [isDeletePatientOpen, setIsDeletePatientOpen] = useState(false);
  const avatarUpload = usePatientAvatarUpload({
    patientId: headerProps.patientDetail.patientId,
    currentPhotoUrl: patient?.avatar ?? null
  });
  const addTreatmentPlanDialog = useAddTreatmentPlanDialog({
    patientId: headerProps.patientDetail.patientId,
    dentistId: patient?.primaryDentistId ?? ''
  });
  const editPatientDialog = useEditPatientDialog({
    patientId: headerProps.patientDetail.patientId,
    patientName: patient?.name ?? '',
    patientPhone: patient?.phone ?? null,
    patientGender: patient?.gender ?? null,
    patientDateOfBirth: patient?.dateOfBirth ?? null
  });
  const dentistsQuery = useQuery(dentistsListQueryOptions());
  const branchesQuery = useQuery(branchesListQueryOptions());
  const hasDoctors =
    dentistsQuery.data?.data && dentistsQuery.data.data.length > 0;
  const hasBranches =
    branchesQuery.data?.data && branchesQuery.data.data.length > 0;
  const canCreateTreatmentPlan = hasDoctors && hasBranches;
  const { hasPermission } = usePermissions();
  const canEditPatient = hasPermission(PERMISSIONS.PATIENTS_UPDATE);
  const canDeletePatient = hasPermission(PERMISSIONS.PATIENTS_DELETE);
  const showActionsMenu = canEditPatient || canDeletePatient;

  if (!patient) {
    return null;
  }

  const patientPayload = {
    id: patient.id,
    firstName: patient.firstName,
    lastName: patient.lastName,
    customId: patient.customId ?? null,
    photoUrl: patient.avatar ?? null,
    primaryDentistId: patient.primaryDentistId ?? null,
    organizationId: patient.organizationId
  };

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
          disabled={!avatarUpload.isStorageEnabled || avatarUpload.isDeleting}
          disabledReason={avatarUpload.disabledReason}
          isUploading={avatarUpload.isUploading}
          isDeleting={avatarUpload.isDeleting}
          onValidate={avatarUpload.validateFile}
          onUpload={avatarUpload.uploadAvatar}
          onDelete={avatarUpload.deleteAvatar}
          onError={(error) =>
            handleApiError(error, t('patientDetail.avatar.uploadFailed'))
          }
        />
        <div className="flex flex-col gap-1 items-start min-w-0">
          <h1 className="text-lg md:text-xl font-semibold text-text-primary truncate max-w-full">
            {patient.name}
          </h1>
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
            onClick={headerProps.patientDetail.openEditNotesDialog}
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
            <span className="truncate max-w-[150px] sm:max-w-[280px]">
              {patient.notes || t('patientDetail.noNotes')}
            </span>
          </motion.div>
        </div>
      </div>
      <div className="flex items-center gap-2 self-end sm:self-auto">
        {canCreateTreatmentPlan ? (
          <Button
            variant="primary"
            onClick={() => addTreatmentPlanDialog.openDialog()}
          >
            {t('patientDetail.createTreatmentPlan')}
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger
              render={
                <span className="inline-block">
                  <Button
                    variant="primary"
                    disabled
                    className="pointer-events-none"
                  >
                    {t('patientDetail.createTreatmentPlan')}
                  </Button>
                </span>
              }
            />
            <TooltipPopup variant="error">
              {!hasBranches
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
                  disabled={headerProps.patientDetail.isDeletingPatient}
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
          props={{
            isOpen: isDeletePatientOpen,
            onClose: closeDeletePatientDialog,
            onConfirm: headerProps.patientDetail.deletePatient,
            patientName: patient.name,
            isDeleting: headerProps.patientDetail.isDeletingPatient
          }}
        />
        <EditNotesDialog
          props={{
            isOpen: headerProps.patientDetail.isEditNotesOpen,
            onClose: headerProps.patientDetail.closeEditNotesDialog,
            patientId: headerProps.patientDetail.patientId,
            currentNotes: patient.notes ?? ''
          }}
        />
        <EditPatientDialog
          props={{
            editPatientDialog
          }}
        />
        <AddTreatmentPlanDialog dialog={addTreatmentPlanDialog} />
      </div>
    </div>
  );
}
