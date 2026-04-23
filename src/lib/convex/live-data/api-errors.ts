export function isPermissionError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const httpError = error as {
      isPermissionError?: boolean;
      status?: number;
    };

    return httpError.isPermissionError === true || httpError.status === 403;
  }

  return false;
}
