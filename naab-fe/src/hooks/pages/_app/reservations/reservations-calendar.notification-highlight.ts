import { RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY } from '@/constants/core/notifications-popover';

export interface ReservationsNotificationHighlightTarget {
  visitIds: string[];
  scheduledAt: number | null;
}

export function readReservationsNotificationHighlight(): ReservationsNotificationHighlightTarget | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const rawValue = window.sessionStorage.getItem(
    RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY
  );
  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      rawValue
    ) as Partial<ReservationsNotificationHighlightTarget>;
    const visitIds = Array.isArray(parsed.visitIds)
      ? parsed.visitIds.filter(
          (visitId): visitId is string =>
            typeof visitId === 'string' && visitId.trim().length > 0
        )
      : [];
    const scheduledAt =
      typeof parsed.scheduledAt === 'number' &&
      Number.isFinite(parsed.scheduledAt)
        ? parsed.scheduledAt
        : null;

    return visitIds.length > 0 ? { visitIds, scheduledAt } : null;
  } catch {
    return null;
  }
}

export function clearReservationsNotificationHighlight() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(
    RESERVATIONS_NOTIFICATION_HIGHLIGHT_STORAGE_KEY
  );
}

export function getInitialSelectedDate(
  target: ReservationsNotificationHighlightTarget | null,
  urlDate: Date | null
): Date {
  if (urlDate) {
    return urlDate;
  }

  return target?.scheduledAt ? new Date(target.scheduledAt) : new Date();
}
