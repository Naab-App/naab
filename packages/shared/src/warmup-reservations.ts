/**
 * Default reservations calendar visit list args (doctor day view).
 * Shared by BE warmup handlers and FE calendar mount so query keys match.
 */
export function getReservationsInitialVisitListParams(nowMs: number = Date.now()) {
  const dayStart = new Date(nowMs);
  dayStart.setHours(0, 0, 0, 0);

  const start = new Date(dayStart);
  start.setDate(start.getDate() - 1);

  const end = new Date(dayStart);
  end.setDate(end.getDate() + 2);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    sortBy: 'scheduledAt' as const,
    sortOrder: 'asc' as const
  };
}
