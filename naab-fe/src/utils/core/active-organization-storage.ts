const OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY =
  'naab:offline-active-organization:v1';
const OFFLINE_ACTIVE_ORGANIZATION_VERSION = 1;
const OFFLINE_ACTIVE_ORGANIZATION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

interface PersistedActiveOrganization {
  version: typeof OFFLINE_ACTIVE_ORGANIZATION_VERSION;
  savedAt: number;
  userId: string | null;
  activeOrganizationId: string;
}

function readActiveOrganizationStorage(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeActiveOrganizationStorage(value: PersistedActiveOrganization) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY,
      JSON.stringify(value)
    );
  } catch {
    void 0;
  }
}

export function clearPersistedActiveOrganization() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY);
  } catch {
    void 0;
  }
}

function isPersistedActiveOrganization(
  value: unknown
): value is PersistedActiveOrganization {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as Partial<PersistedActiveOrganization>;

  return (
    record.version === OFFLINE_ACTIVE_ORGANIZATION_VERSION &&
    typeof record.savedAt === 'number' &&
    (typeof record.userId === 'string' || record.userId === null) &&
    typeof record.activeOrganizationId === 'string' &&
    record.activeOrganizationId.length > 0
  );
}

export function readPersistedActiveOrganization(): PersistedActiveOrganization | null {
  const raw = readActiveOrganizationStorage();
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isPersistedActiveOrganization(parsed)) {
      clearPersistedActiveOrganization();

      return null;
    }

    if (Date.now() - parsed.savedAt > OFFLINE_ACTIVE_ORGANIZATION_MAX_AGE_MS) {
      clearPersistedActiveOrganization();

      return null;
    }

    return parsed;
  } catch {
    clearPersistedActiveOrganization();

    return null;
  }
}

export function readPersistedActiveOrganizationId(
  userId?: string
): string | undefined {
  const parsed = readPersistedActiveOrganization();
  if (!parsed) {
    return undefined;
  }

  if (userId && parsed.userId && parsed.userId !== userId) {
    return undefined;
  }

  return parsed.activeOrganizationId;
}

export function writePersistedActiveOrganizationId(
  activeOrganizationId: string,
  userId?: string
) {
  writeActiveOrganizationStorage({
    version: OFFLINE_ACTIVE_ORGANIZATION_VERSION,
    savedAt: Date.now(),
    userId: userId ?? null,
    activeOrganizationId
  });
}
