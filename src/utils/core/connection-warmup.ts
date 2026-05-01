interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformationLike;
}

const SLOW_EFFECTIVE_CONNECTION_TYPES = new Set(['slow-2g', '2g']);

export function isConnectionWarmupAllowed(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }

  const connection = (navigator as NavigatorWithConnection).connection;
  if (connection?.saveData) {
    return false;
  }

  return !SLOW_EFFECTIVE_CONNECTION_TYPES.has(connection?.effectiveType ?? '');
}
