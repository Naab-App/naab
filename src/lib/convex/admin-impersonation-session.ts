import {
  type ConvexAuthTokens,
  readStoredConvexAuthTokens,
  refreshConvexAuthTokens,
  writeStoredConvexAuthTokens
} from '@/lib/convex/client';

const ADMIN_IMPERSONATION_RETURN_STORAGE_KEY =
  'naab:admin-impersonation-return:v1';
const ADMIN_IMPERSONATION_RETURN_VERSION = 1;

interface StoredAdminImpersonationReturnSession {
  version: typeof ADMIN_IMPERSONATION_RETURN_VERSION;
  savedAt: number;
  tokens: ConvexAuthTokens;
}

function isStoredAdminImpersonationReturnSession(
  value: unknown
): value is StoredAdminImpersonationReturnSession {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as Partial<StoredAdminImpersonationReturnSession>;
  const tokens = record.tokens;

  return (
    record.version === ADMIN_IMPERSONATION_RETURN_VERSION &&
    typeof record.savedAt === 'number' &&
    !!tokens &&
    typeof tokens === 'object' &&
    typeof tokens.token === 'string' &&
    typeof tokens.refreshToken === 'string'
  );
}

function readSessionStorageValue(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSessionStorageValue(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    void 0;
  }
}

function removeSessionStorageValue(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.removeItem(key);
  } catch {
    void 0;
  }
}

function readAdminImpersonationReturnSession(): StoredAdminImpersonationReturnSession | null {
  const raw = readSessionStorageValue(ADMIN_IMPERSONATION_RETURN_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isStoredAdminImpersonationReturnSession(parsed)) {
      removeAdminImpersonationReturnSession();

      return null;
    }

    return parsed;
  } catch {
    removeAdminImpersonationReturnSession();

    return null;
  }
}

export function hasAdminImpersonationReturnSession(): boolean {
  return readAdminImpersonationReturnSession() !== null;
}

export function saveAdminImpersonationReturnSession(): boolean {
  if (hasAdminImpersonationReturnSession()) {
    return true;
  }

  const tokens = readStoredConvexAuthTokens();
  if (!tokens) {
    return false;
  }

  writeSessionStorageValue(
    ADMIN_IMPERSONATION_RETURN_STORAGE_KEY,
    JSON.stringify({
      version: ADMIN_IMPERSONATION_RETURN_VERSION,
      savedAt: Date.now(),
      tokens
    } satisfies StoredAdminImpersonationReturnSession)
  );

  return true;
}

export function removeAdminImpersonationReturnSession(): void {
  removeSessionStorageValue(ADMIN_IMPERSONATION_RETURN_STORAGE_KEY);
}

export async function restoreAdminImpersonationReturnSession(): Promise<boolean> {
  const session = readAdminImpersonationReturnSession();
  if (!session) {
    return false;
  }

  const refreshedTokens = await refreshConvexAuthTokens(
    session.tokens.refreshToken
  );
  const tokens = refreshedTokens ?? session.tokens;
  writeStoredConvexAuthTokens(tokens);
  removeAdminImpersonationReturnSession();

  return true;
}
