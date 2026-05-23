import { SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY } from '@/constants/core/notifications-popover';
import { getTrimmedName } from '@/utils/common/trimmed-string';

export const SELECT_CLINIC_INVITATION_HIGHLIGHT_MS = 1800;

export function readSelectClinicInvitationScrollTargetId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = window.sessionStorage.getItem(
    SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY
  );

  return getTrimmedName(value);
}

export function clearSelectClinicInvitationScrollTargetId() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(
    SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY
  );
}

export function escapeSelectClinicSelectorValue(value: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(value)
    : value.replace(/"/g, '\\"');
}
