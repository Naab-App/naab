interface SignInLocationState {
  prefilledEmail?: string;
}

export function readPrefilledEmailFromLocationState(
  state: unknown
): string | null {
  if (!state || typeof state !== 'object') {
    return null;
  }

  const prefilledEmail = (state as SignInLocationState).prefilledEmail;
  if (typeof prefilledEmail !== 'string') {
    return null;
  }

  const trimmedEmail = prefilledEmail.trim();

  return trimmedEmail.length > 0 ? trimmedEmail : null;
}
