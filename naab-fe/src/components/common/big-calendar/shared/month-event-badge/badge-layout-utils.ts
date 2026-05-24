import type {
  BadgeHeightTier,
  BadgeLayout
} from '@/@types/common/components/big-calendar/shared/month-event-badge/badge-layout-utils';
import type { CalendarEventRenderSegment } from '@/utils/common/big-calendar-segments';

export type {
  BadgeHeightTier,
  BadgeLayout
} from '@/@types/common/components/big-calendar/shared/month-event-badge/badge-layout-utils';

export interface BadgeLayoutSize {
  height: number;

  width: number;
}

const SEGMENT_HORIZONTAL_PADDING_PX = 4;

const COMPACT_HEIGHT_THRESHOLD_PX = 58;

export function resolveSegmentBadgeLayoutSize(params: {
  segment: Pick<CalendarEventRenderSegment, 'startMinutes' | 'endMinutes'>;

  totalColumns: number;

  pixelsPerHour: number;

  columnWidthPx?: number;
}): BadgeLayoutSize {
  const durationMinutes =
    params.segment.endMinutes - params.segment.startMinutes;

  const height = Math.max(0, (durationMinutes / 60) * params.pixelsPerHour);

  const laneWidthPx =
    params.columnWidthPx !== undefined
      ? params.columnWidthPx / params.totalColumns
      : 0;

  const width = Math.max(0, laneWidthPx - SEGMENT_HORIZONTAL_PADDING_PX);

  return { height, width };
}

export function resolveBadgeHeightTier(height: number): BadgeHeightTier {
  if (height <= COMPACT_HEIGHT_THRESHOLD_PX) return 'compact';

  return 'full';
}

export function resolveBadgeLayout(params: {
  height: number;

  width: number;

  showPersonBadge: boolean;

  heightTier: BadgeHeightTier;
}): BadgeLayout {
  if (params.height <= 0 || params.width <= 0) {
    return params.heightTier === 'full' ? 'full' : 'compact';
  }

  if (params.heightTier === 'compact') {
    return 'compact';
  }

  const minFullHeight = params.showPersonBadge ? 64 : 42;

  const minFullWidth = params.showPersonBadge ? 128 : 84;

  if (params.height >= minFullHeight && params.width >= minFullWidth) {
    return 'full';
  }

  return 'compact';
}

export function getBadgeSizeClasses(heightTier: BadgeHeightTier) {
  const isCompact = heightTier === 'compact';

  return {
    rootSpacing: isCompact ? 'px-1.25 py-0.75' : 'px-1.5 py-1',

    rootText: isCompact ? 'text-xs' : 'text-sm',

    contentGap: isCompact ? 'gap-0.25' : 'gap-0.5',

    condensedRowGap: 'gap-1',

    condensedPersonBadgeMaxWidth: isCompact ? 'max-w-[120px]' : 'max-w-[120px]',

    titleText: isCompact
      ? 'text-[11px] leading-[14px] font-semibold'
      : 'text-sm leading-[18px] font-semibold',

    metaText: isCompact
      ? 'text-[10px] leading-[13px]'
      : 'text-xs leading-[16px]',

    iconContainer: isCompact ? 'size-4.5 rounded-lg' : 'size-4.5 rounded-lg',

    icon: isCompact ? 'size-3.5' : 'size-3.5',

    personBadge: isCompact
      ? 'h-4.5 px-1.5 text-[10px] gap-0.5 [&>svg]:size-2.5 [&>svg]:shrink-0'
      : 'h-5 px-1.5 text-sm gap-1 [&>svg]:size-3 [&>svg]:shrink-0'
  };
}
