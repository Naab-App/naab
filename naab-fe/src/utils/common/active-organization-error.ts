const INVALID_ACTIVE_ORGANIZATION_CODES = new Set([
  'NO_ACTIVE_ORGANIZATION',
  'ORGANIZATION_NOT_FOUND',
  'MEMBER_NOT_FOUND',
  'CLINIC_NOT_FOUND',
  'CLINIC_MEMBER_NOT_FOUND',
  'NOT_A_CLINIC_MEMBER'
]);

function readErrorCode(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'UNKNOWN';
  }

  const withGetCode = error as { getCode?: unknown };
  if (typeof withGetCode.getCode === 'function') {
    return String(withGetCode.getCode());
  }

  const data = (error as { data?: unknown }).data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const code = (data as { code?: unknown }).code;

    if (typeof code === 'string') {
      return code;
    }
  }

  if (typeof data === 'string') {
    return data;
  }

  const code = (error as { code?: unknown }).code;

  return typeof code === 'string' ? code : 'UNKNOWN';
}

export function isInvalidActiveOrganizationError(error: unknown): boolean {
  return INVALID_ACTIVE_ORGANIZATION_CODES.has(readErrorCode(error));
}
