import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useId,
  useMemo
} from 'react';
import { handleError } from '@/lib/errors';
import type { Variants } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';
import { cn } from '@/utils/common/cn';

const NOTES_SECTION_MOTION_VARIANTS: Variants = {
  idle: { scale: 1 },
  hover: { scale: 1.02 },
  tap: { scale: 1.02 }
};

const NOTES_IDLE_ICON_VARIANTS: Variants = {
  idle: { y: 0, opacity: 1 },
  hover: { y: -16, opacity: 0 },
  tap: { y: -16, opacity: 0 }
};

const NOTES_EDIT_ICON_VARIANTS: Variants = {
  idle: { y: 16, opacity: 0, rotate: 10 },
  hover: { y: 0, opacity: 1, rotate: 0 },
  tap: { y: 0, opacity: 1, rotate: 0 }
};

const NOTES_ICON_SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 28
};

const NOTES_EDIT_ICON_SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 25
};

const NOTES_SECTION_SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 25
};

interface PatientHeaderProfilePropsHook {
  patientHeader: PatientHeaderHook;
}

export function usePatientHeaderProfile(props: PatientHeaderProfilePropsHook) {
  const { t } = useTranslation();
  const breakpoint = useBreakpoint();
  const avatarFileInputId = useId();
  const patientHeader = props.patientHeader;
  const patient = patientHeader.patient;
  const badgeStack = patientHeader.badgeStack;
  const canEditPatient = patientHeader.canEditPatient;
  const avatarUpload = patientHeader.avatarUpload;

  const isAvatarPickDisabled =
    !canEditPatient || avatarUpload.isDeleting || avatarUpload.isUploading;

  const avatarLabelTabIndex = isAvatarPickDisabled ? -1 : 0;

  const avatarLabelClassName = cn(
    'relative block outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 rounded-md',
    !isAvatarPickDisabled && 'cursor-pointer'
  );

  const avatarDangerRingClassName = patient?.hasDangerAllergy
    ? 'rounded-full ring-2 ring-error ring-offset-2 size-14 md:size-18'
    : '';

  const showBadgeCycleButton =
    badgeStack.hasMultiple &&
    badgeStack.total > 0 &&
    Boolean(badgeStack.activeBadge);

  const notesSectionClassName = cn(
    'grid w-max max-w-[min(100%,28rem)] grid-cols-[auto_minmax(0,1fr)] items-center gap-2 self-start text-xs md:text-sm text-text-secondary bg-background-surface border border-border-default rounded-lg px-2 md:px-3 py-1 md:py-1.5',
    canEditPatient ? 'cursor-pointer' : 'cursor-default'
  );

  const notesMotionWhileHover =
    !canEditPatient || breakpoint.isMobile ? undefined : 'hover';

  const notesMotionWhileTap =
    !canEditPatient || breakpoint.isMobile ? undefined : 'tap';

  const notesMotionVariants = breakpoint.isMobile
    ? undefined
    : NOTES_SECTION_MOTION_VARIANTS;

  const showMobileNotesEditIcon =
    breakpoint.isMobile && canEditPatient && Boolean(patient?.notes);

  const showDesktopNotesIconAnimation = !breakpoint.isMobile;

  const handleAvatarLabelKeyDown = useCallback(
    (event: KeyboardEvent<HTMLLabelElement>) => {
      if (isAvatarPickDisabled) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const element = document.getElementById(avatarFileInputId);
        if (element instanceof HTMLInputElement) {
          element.click();
        }
      }
    },
    [avatarFileInputId, isAvatarPickDisabled]
  );

  const handleNameMouseDown = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!canEditPatient) {
        return;
      }
      if (event.button !== 0) {
        return;
      }
      if (event.detail > 1) {
        event.preventDefault();
      }
      if (event.detail === 2) {
        patientHeader.editPatientDialog.openDialog();
      }
    },
    [canEditPatient, patientHeader.editPatientDialog]
  );

  const handleBadgeCycleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      badgeStack.cycle();
    },
    [badgeStack]
  );

  const handleAvatarUploadError = useCallback((error: unknown) => {
    handleError(error);
  }, []);

  const handleOpenEditNotes = useCallback(() => {
    patientHeader.patientDetail.openEditNotesDialog();
  }, [patientHeader.patientDetail]);

  const nameMouseDownHandler = canEditPatient ? handleNameMouseDown : undefined;

  const notesSectionClickHandler = canEditPatient
    ? handleOpenEditNotes
    : undefined;

  return useMemo(
    () => ({
      t,
      patient,
      badgeStack,
      canEditPatient,
      avatarUpload,
      avatarFileInputId,
      isAvatarPickDisabled,
      avatarLabelTabIndex,
      avatarLabelClassName,
      avatarDangerRingClassName,
      showBadgeCycleButton,
      notesSectionClassName,
      notesMotionWhileHover,
      notesMotionWhileTap,
      notesMotionVariants,
      notesSectionSpringTransition: NOTES_SECTION_SPRING_TRANSITION,
      notesIdleIconVariants: NOTES_IDLE_ICON_VARIANTS,
      notesEditIconVariants: NOTES_EDIT_ICON_VARIANTS,
      notesIconSpringTransition: NOTES_ICON_SPRING_TRANSITION,
      notesEditIconSpringTransition: NOTES_EDIT_ICON_SPRING_TRANSITION,
      showMobileNotesEditIcon,
      showDesktopNotesIconAnimation,
      handleAvatarLabelKeyDown,
      handleBadgeCycleClick,
      handleAvatarUploadError,
      nameMouseDownHandler,
      notesSectionClickHandler
    }),
    [
      avatarDangerRingClassName,
      avatarFileInputId,
      avatarLabelClassName,
      avatarLabelTabIndex,
      avatarUpload,
      badgeStack,
      canEditPatient,
      handleAvatarLabelKeyDown,
      handleAvatarUploadError,
      handleBadgeCycleClick,
      isAvatarPickDisabled,
      nameMouseDownHandler,
      notesMotionVariants,
      notesMotionWhileHover,
      notesMotionWhileTap,
      notesSectionClassName,
      notesSectionClickHandler,
      patient,
      showBadgeCycleButton,
      showDesktopNotesIconAnimation,
      showMobileNotesEditIcon,
      t
    ]
  );
}

export type PatientHeaderProfileViewModel = ReturnType<
  typeof usePatientHeaderProfile
>;
