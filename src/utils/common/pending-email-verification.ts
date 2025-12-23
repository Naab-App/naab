export type PendingEmailVerification = {
  email: string;
  createdAt: number;
  resendAvailableAt?: number;
};

const STORAGE_KEY = 'pending-email-verification';

const getStorage = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.localStorage;
};

const parseStoredValue = (value: string | null) => {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as PendingEmailVerification;
    if (!parsed || typeof parsed.email !== 'string') {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};

export const getPendingEmailVerification = () => {
  const storage = getStorage();
  if (!storage) {
    return null;
  }

  return parseStoredValue(storage.getItem(STORAGE_KEY));
};

export const setPendingEmailVerification = (
  next: PendingEmailVerification
) => {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.setItem(STORAGE_KEY, JSON.stringify(next));
};

export const updatePendingEmailVerification = (
  updates: Partial<PendingEmailVerification>
) => {
  const current = getPendingEmailVerification();
  if (!current && !updates.email) {
    return;
  }

  const next: PendingEmailVerification = {
    email: updates.email ?? current?.email ?? '',
    createdAt: updates.createdAt ?? current?.createdAt ?? Date.now(),
    resendAvailableAt:
      'resendAvailableAt' in updates
        ? updates.resendAvailableAt
        : current?.resendAvailableAt
  };

  if (!next.email) {
    return;
  }

  setPendingEmailVerification(next);
};

export const clearPendingEmailVerification = () => {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.removeItem(STORAGE_KEY);
};
