import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

type BadgeStack = PatientHeaderHook['badgeStack'];
type BadgeItem = BadgeStack['activeBadge'];

function areBadgeItemsEqual(prevItem: BadgeItem, nextItem: BadgeItem) {
  return (
    prevItem?.key === nextItem?.key &&
    prevItem?.variant === nextItem?.variant &&
    prevItem?.label === nextItem?.label
  );
}

export function areBadgeStacksEqual(
  prevBadgeStack: BadgeStack,
  nextBadgeStack: BadgeStack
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

export function areAvatarUploadHeaderFieldsEqual(
  prevHeader: PatientHeaderHook,
  nextHeader: PatientHeaderHook
) {
  const prevUpload = prevHeader.avatarUpload;
  const nextUpload = nextHeader.avatarUpload;

  return (
    prevUpload.accept === nextUpload.accept &&
    prevUpload.isUploading === nextUpload.isUploading &&
    prevUpload.isDeleting === nextUpload.isDeleting &&
    prevUpload.validateFile === nextUpload.validateFile &&
    prevUpload.uploadAvatar === nextUpload.uploadAvatar &&
    prevUpload.deleteAvatar === nextUpload.deleteAvatar
  );
}
