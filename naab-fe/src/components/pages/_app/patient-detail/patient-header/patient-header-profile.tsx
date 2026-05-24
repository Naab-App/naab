import { memo } from 'react';
import {
  ArrowsClockwiseIcon,
  NoteIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { AvatarUpload } from '@/components/common/avatar-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { PatientAvatarBadgeStack } from '@/components/pages/_app/patient-detail/patient-header/patient-avatar-badge-stack';
import { IconButton } from '@/components/ui/icon-button';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { usePatientHeaderProfile } from '@/hooks/pages/_app/patient-detail/patient-header/patient-header-profile';
import {
  areAvatarUploadHeaderFieldsEqual,
  areBadgeStacksEqual
} from '@/utils/pages/_app/patient-detail/patient-header-memo';

interface PatientHeaderProfileProps {
  patientHeader: PatientHeaderHook;
}

function PatientHeaderProfileComponent(props: PatientHeaderProfileProps) {
  const patientHeaderProfile = usePatientHeaderProfile(props);

  if (!patientHeaderProfile.patient) {
    return null;
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
      <div className="relative shrink-0 pb-2">
        <label
          htmlFor={patientHeaderProfile.avatarFileInputId}
          tabIndex={patientHeaderProfile.avatarLabelTabIndex}
          className={patientHeaderProfile.avatarLabelClassName}
          onKeyDown={patientHeaderProfile.handleAvatarLabelKeyDown}
        >
          <div className={patientHeaderProfile.avatarDangerRingClassName}>
            <AvatarUpload
              name={patientHeaderProfile.patient.name}
              imageUrl={patientHeaderProfile.patient.avatar}
              inputId={patientHeaderProfile.avatarFileInputId}
              triggerViaLabel
              avatarClassName="size-14 md:size-18"
              initialsClassName="text-xl md:text-2xl font-semibold text-primary"
              actionLabel={patientHeaderProfile.t(
                'patientDetail.avatar.changePhoto'
              )}
              accept={patientHeaderProfile.avatarUpload.accept}
              disabled={patientHeaderProfile.isAvatarPickDisabled}
              isUploading={patientHeaderProfile.avatarUpload.isUploading}
              isDeleting={patientHeaderProfile.avatarUpload.isDeleting}
              onValidate={patientHeaderProfile.avatarUpload.validateFile}
              onUpload={patientHeaderProfile.avatarUpload.uploadAvatar}
              onDelete={patientHeaderProfile.avatarUpload.deleteAvatar}
              onError={patientHeaderProfile.handleAvatarUploadError}
            />
          </div>
          <PatientAvatarBadgeStack
            badgeStack={patientHeaderProfile.badgeStack}
          />
        </label>
        {patientHeaderProfile.showBadgeCycleButton && (
          <IconButton
            type="button"
            variant="ghost"
            size="equal"
            roundness="full"
            tooltip={patientHeaderProfile.t(
              'patientDetail.badges.cycleBadges'
            )}
            className="absolute -bottom-1.5 end-0 z-[5] min-h-6 min-w-6 bg-background-surface/90 border border-border-default shadow-sm"
            icon={
              <ArrowsClockwiseIcon className="size-3.5 text-text-secondary" />
            }
            onClick={patientHeaderProfile.handleBadgeCycleClick}
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 items-stretch">
        <TruncateText
          as="h1"
          className="min-w-0 w-fit max-w-full cursor-text text-lg font-semibold text-text-primary md:text-xl"
          onMouseDown={patientHeaderProfile.nameMouseDownHandler}
        >
          {patientHeaderProfile.patient.name}
        </TruncateText>
        <motion.div
          className={patientHeaderProfile.notesSectionClassName}
          initial="idle"
          animate="idle"
          whileHover={patientHeaderProfile.notesMotionWhileHover}
          whileTap={patientHeaderProfile.notesMotionWhileTap}
          variants={patientHeaderProfile.notesMotionVariants}
          transition={patientHeaderProfile.notesSectionSpringTransition}
          onClick={patientHeaderProfile.notesSectionClickHandler}
        >
          <motion.div className="relative size-4 shrink-0 overflow-hidden">
            {patientHeaderProfile.showDesktopNotesIconAnimation ? (
              <>
                <motion.div
                  className="absolute inset-0 flex items-center justify-center"
                  variants={patientHeaderProfile.notesIdleIconVariants}
                  transition={patientHeaderProfile.notesIconSpringTransition}
                >
                  <NoteIcon className="size-4 text-text-tertiary" />
                </motion.div>
                <motion.div
                  className="absolute inset-0 flex items-center justify-center"
                  variants={patientHeaderProfile.notesEditIconVariants}
                  transition={
                    patientHeaderProfile.notesEditIconSpringTransition
                  }
                >
                  <PencilSimpleIcon className="size-4 text-primary" />
                </motion.div>
              </>
            ) : patientHeaderProfile.showMobileNotesEditIcon ? (
              <PencilSimpleIcon className="size-4 text-primary" />
            ) : (
              <NoteIcon className="size-4 text-text-tertiary" />
            )}
          </motion.div>
          <TruncateText
            as="div"
            className="min-w-0 w-full max-w-full text-start"
          >
            {patientHeaderProfile.patient.notes ||
              patientHeaderProfile.t('patientDetail.noNotes')}
          </TruncateText>
        </motion.div>
      </div>
    </div>
  );
}

function arePatientHeaderProfilePropsEqual(
  prev: PatientHeaderProfileProps,
  next: PatientHeaderProfileProps
) {
  const prevHeader = prev.patientHeader;
  const nextHeader = next.patientHeader;

  return (
    prevHeader.patient === nextHeader.patient &&
    areBadgeStacksEqual(prevHeader.badgeStack, nextHeader.badgeStack) &&
    areAvatarUploadHeaderFieldsEqual(prevHeader, nextHeader) &&
    prevHeader.canEditPatient === nextHeader.canEditPatient &&
    prevHeader.editPatientDialog.openDialog ===
      nextHeader.editPatientDialog.openDialog &&
    prevHeader.patientDetail.openEditNotesDialog ===
      nextHeader.patientDetail.openEditNotesDialog
  );
}

export const PatientHeaderProfile = memo(
  PatientHeaderProfileComponent,
  arePatientHeaderProfilePropsEqual
);
