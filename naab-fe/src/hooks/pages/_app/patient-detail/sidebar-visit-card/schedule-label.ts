import type { VisitResponse } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import type { TFunction } from 'i18next';
import {
  formatDayMonth,
  formatDurationHumanReadable,
  formatTime
} from '@/utils/common/date-format';

export const DEFAULT_VISIT_DURATION_MINUTES = 30;

export function resolveDurationMinutes(
  scheduledAt: string | null | undefined,
  endTime: string | null | undefined
): number {
  if (!scheduledAt || !endTime) {
    return DEFAULT_VISIT_DURATION_MINUTES;
  }

  const start = new Date(scheduledAt).getTime();
  const end = new Date(endTime).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return DEFAULT_VISIT_DURATION_MINUTES;
  }

  const diff = Math.round((end - start) / 60000);

  return diff > 0 ? diff : DEFAULT_VISIT_DURATION_MINUTES;
}

interface FormatVisitScheduleLabelOptions {
  visit: Pick<VisitResponse, 'scheduledAt' | 'endTime'>;
  locale: string;
  notScheduledLabel: string;
  includeDuration?: boolean;
  t: TFunction;
}

export function formatVisitScheduleLabel(
  options: FormatVisitScheduleLabelOptions
) {
  const {
    visit,
    locale,
    notScheduledLabel,
    includeDuration = true,
    t
  } = options;
  if (!visit.scheduledAt) {
    return notScheduledLabel;
  }

  const datePart = `${formatDayMonth(locale, visit.scheduledAt)}, ${formatTime(locale, visit.scheduledAt)}`;
  if (!includeDuration || !visit.endTime) {
    return datePart;
  }

  const durationText = formatDurationHumanReadable(
    resolveDurationMinutes(visit.scheduledAt, visit.endTime),
    t
  );

  return durationText ? `${datePart} (${durationText})` : datePart;
}

export function resolveVisitEndTime(
  scheduledAt: Date,
  durationMinutes: number
): string {
  return addMinutes(scheduledAt, durationMinutes).toISOString();
}
