const SLOT_DURATION_MS = 15 * 60_000;
const MAX_ITERATIONS = 200;

interface VisitTimeSlot {
  scheduledAt: string | null;
  endTime: string | null;
  status?: string;
}

interface SlotResult {
  scheduledAt: string;
  endTime: string;
}

function ceilToQuarterHour(date: Date): Date {
  const ms = date.getTime();
  const remainder = ms % SLOT_DURATION_MS;
  if (remainder === 0) return new Date(ms);

  return new Date(ms + (SLOT_DURATION_MS - remainder));
}

function slotsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

function getActiveVisitIntervals(
  visits: VisitTimeSlot[]
): Array<{ start: number; end: number }> {
  return visits
    .filter(
      (v) =>
        v.scheduledAt != null &&
        v.endTime != null &&
        v.status !== 'cancelled'
    )
    .map((v) => ({
      start: new Date(v.scheduledAt!).getTime(),
      end: new Date(v.endTime!).getTime()
    }))
    .filter((iv) => Number.isFinite(iv.start) && Number.isFinite(iv.end));
}

export function hasCollisionAtTime(
  visits: VisitTimeSlot[],
  time: Date
): boolean {
  const t = time.getTime();
  const intervals = getActiveVisitIntervals(visits);

  return intervals.some((iv) => t >= iv.start && t < iv.end);
}

function findNextFreeSlot(visits: VisitTimeSlot[]): SlotResult {
  const intervals = getActiveVisitIntervals(visits);
  let candidate = ceilToQuarterHour(new Date());

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const cStart = candidate.getTime();
    const cEnd = cStart + SLOT_DURATION_MS;

    const blocker = intervals.find((iv) =>
      slotsOverlap(cStart, cEnd, iv.start, iv.end)
    );

    if (!blocker) {
      return {
        scheduledAt: candidate.toISOString(),
        endTime: new Date(cEnd).toISOString()
      };
    }

    candidate = ceilToQuarterHour(new Date(blocker.end));
  }

  const fallback = ceilToQuarterHour(new Date());

  return {
    scheduledAt: fallback.toISOString(),
    endTime: new Date(fallback.getTime() + SLOT_DURATION_MS).toISOString()
  };
}

export function findAvailableVisitSlot(
  visits: VisitTimeSlot[]
): SlotResult {
  const now = new Date();

  if (!hasCollisionAtTime(visits, now)) {
    return {
      scheduledAt: now.toISOString(),
      endTime: new Date(now.getTime() + SLOT_DURATION_MS).toISOString()
    };
  }

  return findNextFreeSlot(visits);
}
