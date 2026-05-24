import type { VisitResponse } from '@/lib/convex/data/visits';
import type { TFunction } from 'i18next';
import {
  formatDayMonth,
  formatDurationHumanReadable,
  formatTime
} from '@/utils/common/date-format';

export const VISIT_DEFAULT_DURATION_MINUTES = 30;

export function resolveVisitDurationMinutes(
  scheduledAt: string | null | undefined,
  endTime: string | null | undefined
): number {
  if (!scheduledAt || !endTime) return VISIT_DEFAULT_DURATION_MINUTES;

  const start = new Date(scheduledAt).getTime();
  const end = new Date(endTime).getTime();
  const minutes =
    Number.isFinite(start) && Number.isFinite(end)
      ? Math.round((end - start) / 60000)
      : 0;

  return minutes > 0 ? minutes : VISIT_DEFAULT_DURATION_MINUTES;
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
): string {
  const scheduledAt = options.visit.scheduledAt;
  if (!scheduledAt) return options.notScheduledLabel;

  const datePart = `${formatDayMonth(options.locale, scheduledAt)}, ${formatTime(options.locale, scheduledAt)}`;
  const endTime = options.visit.endTime;

  if (!options.includeDuration || !endTime) return datePart;

  const durationText = formatDurationHumanReadable(
    resolveVisitDurationMinutes(scheduledAt, endTime),
    options.t
  );

  return durationText ? `${datePart} (${durationText})` : datePart;
}
