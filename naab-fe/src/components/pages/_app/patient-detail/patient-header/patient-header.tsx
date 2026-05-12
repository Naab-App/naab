import { memo } from 'react';
import { PatientHeaderActions } from '@/components/pages/_app/patient-detail/patient-header/patient-header-actions';
import { PatientHeaderProfile } from '@/components/pages/_app/patient-detail/patient-header/patient-header-profile';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderProps {
  patientHeader: PatientHeaderHook;
}

function PatientHeaderComponent(props: PatientHeaderProps) {
  const patientHeader = props.patientHeader;

  if (!patientHeader.patient) {
    return null;
  }

  return (
    <div className="flex min-w-0 sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <PatientHeaderProfile patientHeader={patientHeader} />
      <PatientHeaderActions patientHeader={patientHeader} />
    </div>
  );
}

function arePatientHeaderPropsEqual(
  prev: PatientHeaderProps,
  next: PatientHeaderProps
) {
  const prevHeader = prev.patientHeader;
  const nextHeader = next.patientHeader;

  return (
    prevHeader.patient === nextHeader.patient &&
    areBadgeStackPropsEqual(prevHeader, nextHeader) &&
    areAvatarUploadPropsEqual(prevHeader, nextHeader) &&
    prevHeader.canCreateVisit === nextHeader.canCreateVisit &&
    prevHeader.canEditPatient === nextHeader.canEditPatient &&
    prevHeader.canUploadAttachments === nextHeader.canUploadAttachments &&
    prevHeader.canManageFamily === nextHeader.canManageFamily &&
    prevHeader.contactAction === nextHeader.contactAction &&
    prevHeader.patientPhone === nextHeader.patientPhone &&
    prevHeader.patientEmail === nextHeader.patientEmail &&
    prevHeader.phoneActionLabel === nextHeader.phoneActionLabel &&
    prevHeader.hasPhone === nextHeader.hasPhone &&
    prevHeader.isPhoneCopied === nextHeader.isPhoneCopied &&
    prevHeader.patientDetail.openEditNotesDialog ===
      nextHeader.patientDetail.openEditNotesDialog &&
    prevHeader.editPatientDialog.openDialog ===
      nextHeader.editPatientDialog.openDialog &&
    prevHeader.handlePhoneCallPointerDown ===
      nextHeader.handlePhoneCallPointerDown &&
    prevHeader.handlePhoneCallPointerCancel ===
      nextHeader.handlePhoneCallPointerCancel &&
    prevHeader.handlePhoneCallClick === nextHeader.handlePhoneCallClick &&
    prevHeader.openUploadDialog === nextHeader.openUploadDialog &&
    prevHeader.handleOpenCreateVisit === nextHeader.handleOpenCreateVisit &&
    prevHeader.handleOpenSendSmsDialog === nextHeader.handleOpenSendSmsDialog &&
    prevHeader.openAddToFamilyDialog === nextHeader.openAddToFamilyDialog
  );
}

function areBadgeStackPropsEqual(
  prevHeader: PatientHeaderHook,
  nextHeader: PatientHeaderHook
) {
  return (
    prevHeader.badgeStack.total === nextHeader.badgeStack.total &&
    prevHeader.badgeStack.hasMultiple === nextHeader.badgeStack.hasMultiple &&
    prevHeader.badgeStack.activeIndex === nextHeader.badgeStack.activeIndex &&
    prevHeader.badgeStack.nextIndex === nextHeader.badgeStack.nextIndex &&
    prevHeader.badgeStack.cycle === nextHeader.badgeStack.cycle &&
    areBadgeItemsEqual(
      prevHeader.badgeStack.activeBadge,
      nextHeader.badgeStack.activeBadge
    ) &&
    areBadgeItemsEqual(
      prevHeader.badgeStack.nextBadge,
      nextHeader.badgeStack.nextBadge
    )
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

export const PatientHeader = memo(
  PatientHeaderComponent,
  arePatientHeaderPropsEqual
);
