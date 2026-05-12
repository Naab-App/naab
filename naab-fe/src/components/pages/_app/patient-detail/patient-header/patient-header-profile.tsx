import { type KeyboardEvent, memo, useId } from 'react';
import { handleAppError } from '@/lib/errors';
import {
  ArrowsClockwiseIcon,
  NoteIcon,
  PencilSimpleIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { AvatarUpload } from '@/components/common/avatar-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { cn } from '@/utils/common/cn';

interface PatientHeaderProfileProps {
  patientHeader: PatientHeaderHook;
}

function PatientHeaderProfileComponent(props: PatientHeaderProfileProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const avatarFileInputId = useId();
  const patient = props.patientHeader.patient;
  const badgeStack = props.patientHeader.badgeStack;
  const canEditPatient = props.patientHeader.canEditPatient;
  const isAvatarPickDisabled =
    !canEditPatient ||
    props.patientHeader.avatarUpload.isDeleting ||
    props.patientHeader.avatarUpload.isUploading;

  const handleAvatarLabelKeyDown = (e: KeyboardEvent<HTMLLabelElement>) => {
    if (isAvatarPickDisabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const el = document.getElementById(avatarFileInputId);
      if (el instanceof HTMLInputElement) {
        el.click();
      }
    }
  };

  if (!patient) {
    return null;
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
      <div className="relative shrink-0 pb-2">
        <label
          htmlFor={avatarFileInputId}
          tabIndex={isAvatarPickDisabled ? -1 : 0}
          className={cn(
            'relative block outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 rounded-md',
            !isAvatarPickDisabled && 'cursor-pointer'
          )}
          onKeyDown={handleAvatarLabelKeyDown}
        >
          <div
            className={
              patient.hasDangerAllergy
                ? 'rounded-full ring-2 ring-error ring-offset-2 size-14 md:size-18'
                : ''
            }
          >
            <AvatarUpload
              name={patient.name}
              imageUrl={patient.avatar}
              inputId={avatarFileInputId}
              triggerViaLabel
              avatarClassName="size-14 md:size-18"
              initialsClassName="text-xl md:text-2xl font-semibold text-primary"
              actionLabel={t('patientDetail.avatar.changePhoto')}
              accept={props.patientHeader.avatarUpload.accept}
              disabled={isAvatarPickDisabled}
              isUploading={props.patientHeader.avatarUpload.isUploading}
              isDeleting={props.patientHeader.avatarUpload.isDeleting}
              onValidate={props.patientHeader.avatarUpload.validateFile}
              onUpload={props.patientHeader.avatarUpload.uploadAvatar}
              onDelete={props.patientHeader.avatarUpload.deleteAvatar}
              onError={(error) => handleAppError(error)}
            />
          </div>
          <PatientAvatarBadgeStack badgeStack={badgeStack} />
        </label>
        {badgeStack.hasMultiple &&
          badgeStack.total > 0 &&
          badgeStack.activeBadge && (
            <IconButton
              type="button"
              variant="ghost"
              size="equal"
              roundness="full"
              tooltip={t('patientDetail.badges.cycleBadges')}
              className="absolute -bottom-1.5 end-0 z-[5] min-h-6 min-w-6 bg-background-surface/90 border border-border-default shadow-sm"
              icon={
                <ArrowsClockwiseIcon className="size-3.5 text-text-secondary" />
              }
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                badgeStack.cycle();
              }}
            />
          )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 items-stretch">
        <TruncateText
          as="h1"
          style={{ maxWidth: '100%' }}
          className="min-w-0 w-fit max-w-fit cursor-text text-lg font-semibold text-text-primary md:text-xl"
          onMouseDown={
            canEditPatient
              ? (e) => {
                  if (e.button !== 0) return;
                  if (e.detail > 1) e.preventDefault();
                  if (e.detail === 2) {
                    props.patientHeader.editPatientDialog.openDialog();
                  }
                }
              : undefined
          }
        >
          {patient.name}
        </TruncateText>
        <motion.div
          className={cn(
            'grid w-max max-w-[min(100%,28rem)] grid-cols-[auto_minmax(0,1fr)] items-center gap-2 self-start text-xs md:text-sm text-text-secondary bg-background-surface border border-border-default rounded-lg px-2 md:px-3 py-1 md:py-1.5',
            canEditPatient ? 'cursor-pointer' : 'cursor-default'
          )}
          initial="idle"
          animate="idle"
          whileHover={!canEditPatient || isMobile ? undefined : 'hover'}
          whileTap={!canEditPatient || isMobile ? undefined : 'tap'}
          variants={
            isMobile
              ? undefined
              : {
                  idle: { scale: 1 },
                  hover: { scale: 1.02 },
                  tap: { scale: 1.02 }
                }
          }
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={
            canEditPatient
              ? props.patientHeader.patientDetail.openEditNotesDialog
              : undefined
          }
        >
          <motion.div className="relative size-4 shrink-0 overflow-hidden">
            {isMobile ? (
              canEditPatient && patient.notes ? (
                <PencilSimpleIcon className="size-4 text-primary" />
              ) : (
                <NoteIcon className="size-4 text-text-tertiary" />
              )
            ) : (
              <>
                <motion.div
                  className="absolute inset-0 flex items-center justify-center"
                  variants={{
                    idle: { y: 0, opacity: 1 },
                    hover: { y: -16, opacity: 0 },
                    tap: { y: -16, opacity: 0 }
                  }}
                  transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                >
                  <NoteIcon className="size-4 text-text-tertiary" />
                </motion.div>
                <motion.div
                  className="absolute inset-0 flex items-center justify-center"
                  variants={{
                    idle: { y: 16, opacity: 0, rotate: 10 },
                    hover: { y: 0, opacity: 1, rotate: 0 },
                    tap: { y: 0, opacity: 1, rotate: 0 }
                  }}
                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                >
                  <PencilSimpleIcon className="size-4 text-primary" />
                </motion.div>
              </>
            )}
          </motion.div>
          <TruncateText
            as="div"
            className="min-w-0 w-full max-w-full text-start"
          >
            {patient.notes || t('patientDetail.noNotes')}
          </TruncateText>
        </motion.div>
      </div>
    </div>
  );
}

interface PatientAvatarBadgeStackProps {
  badgeStack: PatientHeaderHook['badgeStack'];
}

function PatientAvatarBadgeStackComponent(props: PatientAvatarBadgeStackProps) {
  const { badgeStack } = props;

  if (badgeStack.total === 0 || !badgeStack.activeBadge) {
    return null;
  }

  return (
    <div className="absolute -bottom-1.5 inset-x-0 flex justify-center rounded-md">
      <Badge
        variant={badgeStack.activeBadge.variant}
        className="text-[10px] leading-tight px-1.5 py-0.5 whitespace-nowrap"
      >
        {badgeStack.activeBadge.label}
      </Badge>
    </div>
  );
}

const PatientAvatarBadgeStack = memo(
  PatientAvatarBadgeStackComponent,
  (prev, next) => areBadgeStacksEqual(prev.badgeStack, next.badgeStack)
);

function arePatientHeaderProfilePropsEqual(
  prev: PatientHeaderProfileProps,
  next: PatientHeaderProfileProps
) {
  const prevHeader = prev.patientHeader;
  const nextHeader = next.patientHeader;

  return (
    prevHeader.patient === nextHeader.patient &&
    areBadgeStackPropsEqual(prevHeader, nextHeader) &&
    areAvatarUploadPropsEqual(prevHeader, nextHeader) &&
    prevHeader.canEditPatient === nextHeader.canEditPatient &&
    prevHeader.editPatientDialog.openDialog ===
      nextHeader.editPatientDialog.openDialog &&
    prevHeader.patientDetail.openEditNotesDialog ===
      nextHeader.patientDetail.openEditNotesDialog
  );
}

function areBadgeStackPropsEqual(
  prevHeader: PatientHeaderHook,
  nextHeader: PatientHeaderHook
) {
  return areBadgeStacksEqual(prevHeader.badgeStack, nextHeader.badgeStack);
}

function areBadgeStacksEqual(
  prevBadgeStack: PatientHeaderHook['badgeStack'],
  nextBadgeStack: PatientHeaderHook['badgeStack']
) {
  return (
    prevBadgeStack.total === nextBadgeStack.total &&
    prevBadgeStack.hasMultiple === nextBadgeStack.hasMultiple &&
    prevBadgeStack.activeIndex === nextBadgeStack.activeIndex &&
    prevBadgeStack.nextIndex === nextBadgeStack.nextIndex &&
    prevBadgeStack.cycle === nextBadgeStack.cycle &&
    areBadgeItemsEqual(
      prevBadgeStack.activeBadge,
      nextBadgeStack.activeBadge
    ) &&
    areBadgeItemsEqual(prevBadgeStack.nextBadge, nextBadgeStack.nextBadge)
  );
}

function areBadgeItemsEqual(
  prevItem: PatientHeaderHook['badgeStack']['activeBadge'],
  nextItem: PatientHeaderHook['badgeStack']['activeBadge']
) {
  return (
    prevItem?.key === nextItem?.key &&
    prevItem?.variant === nextItem?.variant &&
    prevItem?.label === nextItem?.label
  );
}

function areAvatarUploadPropsEqual(
  prevHeader: PatientHeaderHook,
  nextHeader: PatientHeaderHook
) {
  return (
    prevHeader.avatarUpload.accept === nextHeader.avatarUpload.accept &&
    prevHeader.avatarUpload.isUploading ===
      nextHeader.avatarUpload.isUploading &&
    prevHeader.avatarUpload.isDeleting === nextHeader.avatarUpload.isDeleting &&
    prevHeader.avatarUpload.validateFile ===
      nextHeader.avatarUpload.validateFile &&
    prevHeader.avatarUpload.uploadAvatar ===
      nextHeader.avatarUpload.uploadAvatar &&
    prevHeader.avatarUpload.deleteAvatar ===
      nextHeader.avatarUpload.deleteAvatar
  );
}

export const PatientHeaderProfile = memo(
  PatientHeaderProfileComponent,
  arePatientHeaderProfilePropsEqual
);
