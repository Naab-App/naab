export interface UserDisplayNameFields {
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

export function formatUserDisplayName(
  user: UserDisplayNameFields | null | undefined,
  fallback = 'Someone'
): string {
  if (!user) {
    return fallback;
  }

  if (typeof user.name === 'string' && user.name.trim().length > 0) {
    return user.name.trim();
  }

  const combined = [user.firstName, user.lastName]
    .filter(
      (part): part is string =>
        typeof part === 'string' && part.trim().length > 0
    )
    .join(' ')
    .trim();

  if (combined.length > 0) {
    return combined;
  }

  if (typeof user.email === 'string' && user.email.trim().length > 0) {
    return user.email.trim();
  }

  return fallback;
}
