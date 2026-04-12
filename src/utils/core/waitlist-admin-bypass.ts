const WAITLIST_ADMIN_STORAGE_KEY = 'admin';
const WAITLIST_ADMIN_STORAGE_VALUE = 'admin';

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
 * When false, the SPA is restricted to the public waitlist route unless this
 * bypass is set in localStorage (used to reach sign-in and the authenticated app).
 */
export function hasWaitlistAdminBypass(): boolean {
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
