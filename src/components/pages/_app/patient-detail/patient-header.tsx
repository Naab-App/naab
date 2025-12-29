import {
  DotsThreeVerticalIcon,
  NoteIcon,
  PencilSimpleIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { EditNotesDialog } from './edit-notes-dialog';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useCreateAppointmentDialogStore } from '@/stores/create-appointment-dialog';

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

  return (
    <div className="flex items-center justify-between px-6 py-6 border-b border-border-default">
      <div className="flex items-center gap-4">
        <div className="size-18 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
          {patient.avatar ? (
            <img
              src={patient.avatar}
              alt={patient.name}
              className="size-full object-cover"
            />
          ) : (
            <span className="text-2xl font-semibold text-primary">
              {patient.name.charAt(0)}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1 items-start">
          <h1 className="text-xl font-semibold text-text-primary">
            {patient.name}
          </h1>
          <motion.div
            className="flex items-center gap-2 text-sm text-text-secondary bg-background-surface border border-border-default rounded-lg px-3 py-1.5 cursor-pointer"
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
            <div className="relative size-4 overflow-hidden">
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
            <span className="truncate max-w-[280px]">
              {patient.notes || t('patientDetail.noNotes')}
            </span>
          </motion.div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={() =>
            openCreateAppointmentDialog({
              patientId: patientPayload.id,
              patient: patientPayload
            })
          }
        >
          {t('patientDetail.createAppointment')}
        </Button>
        {/* <Button variant="outline">
          {t('patientDetail.createTreatmentPlan')}
        </Button> */}
        <Menu>
          <MenuTrigger render={<Button variant="outline" size="equal" />}>
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-48">
            <MenuItem
              className="cursor-pointer text-error"
              variant="destructive"
              onClick={headerProps.patientDetail.deletePatient}
            >
              <TrashIcon className="size-4" />
              {t('patientDetail.delete')}
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>
      <EditNotesDialog
        props={{
          isOpen: headerProps.patientDetail.isEditNotesOpen,
          onClose: headerProps.patientDetail.closeEditNotesDialog,
          patientId: headerProps.patientDetail.patientId,
          currentNotes: patient.notes ?? ''
        }}
      />
    </div>
  );
}
