import { IS_WAITLIST_ROUTE_GATE_DISABLED } from '@/constants/core/waitlist-admin-bypass';

const WAITLIST_ADMIN_STORAGE_KEY = 'admin';
const WAITLIST_ADMIN_STORAGE_VALUE = 'admin';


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
