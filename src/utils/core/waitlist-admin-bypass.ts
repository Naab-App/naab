import { IS_WAITLIST_ROUTE_GATE_DISABLED } from '@/constants/core/waitlist-admin-bypass';

const WAITLIST_ADMIN_STORAGE_KEY = 'admin';
const WAITLIST_ADMIN_STORAGE_VALUE = 'admin';

/**
 * When true, {@link hasWaitlistAdminBypass} always succeeds and the app no longer
 * redirects visitors to `/waitlist`. Set back to false to restore the gate.
 */
export { IS_WAITLIST_ROUTE_GATE_DISABLED } from '@/constants/core/waitlist-admin-bypass';

export function enableWaitlistAdminBypass(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      WAITLIST_ADMIN_STORAGE_KEY,
      WAITLIST_ADMIN_STORAGE_VALUE
    );
  } catch {
    void 0;
  }
}

/**
 * When false (and {@link IS_WAITLIST_ROUTE_GATE_DISABLED} is false), the SPA is
 * restricted to the public waitlist route unless this bypass is set in
 * localStorage (used to reach sign-in and the authenticated app).
 */
export function hasWaitlistAdminBypass(): boolean {
  if (IS_WAITLIST_ROUTE_GATE_DISABLED) {
    return true;
  }

  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return (
      window.localStorage.getItem(WAITLIST_ADMIN_STORAGE_KEY) ===
      WAITLIST_ADMIN_STORAGE_VALUE
    );
  } catch {
    return false;
  }
}
