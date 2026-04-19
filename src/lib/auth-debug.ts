function isDebugEnabled(): boolean {
  return import.meta.env.DEV;
}

function getCurrentPathname(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.location.pathname;
}

export function debugAuthFlow(
  event: string,
  details?: Record<string, unknown>
): void {
  if (!isDebugEnabled()) {
    return;
  }

  const payload = {
    at: new Date().toISOString(),
    path: getCurrentPathname(),
    ...details
  };

  console.warn(`[auth-debug] ${event}`, payload);
}

export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
    };
  }

  return {
    value: error
  };
}
