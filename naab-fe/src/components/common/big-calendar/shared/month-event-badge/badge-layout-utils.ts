import type {
  BadgeHeightTier,
  BadgeLayout
} from '@/@types/common/components/big-calendar/shared/month-event-badge/badge-layout-utils';

export type {
  BadgeHeightTier,
  BadgeLayout
} from '@/@types/common/components/big-calendar/shared/month-event-badge/badge-layout-utils';

type BadgeSizeClasses = {
  rootSpacing: string;
  rootText: string;
  contentGap: string;
  condensedRowGap: string;
  condensedPersonBadgeMaxWidth: string;
  titleText: string;
  metaText: string;
  iconContainer: string;
  icon: string;
  personBadge: string;
};

const BADGE_SIZE_BY_TIER: Record<BadgeHeightTier, BadgeSizeClasses> = {
  tiny: {
    rootSpacing: 'px-1 py-0.5',
    rootText: 'text-[9px]',
    contentGap: 'gap-0.25',
    condensedRowGap: 'gap-0.5',
    condensedPersonBadgeMaxWidth: 'max-w-[72px]',
    titleText: 'text-[9px] leading-[11px] font-semibold tracking-tight',
    metaText: 'text-[8px] leading-[10px] font-medium',
    iconContainer: 'size-3.5 rounded-md',
    icon: 'size-2.5',
    personBadge:
      'h-3.5 px-1 text-[8px] gap-0.5 [&>svg]:size-2 [&>svg]:shrink-0'
  },
  small: {
    rootSpacing: 'px-1 py-0.5',
    rootText: 'text-[10px]',
    contentGap: 'gap-0.25',
    condensedRowGap: 'gap-[3px]',
    condensedPersonBadgeMaxWidth: 'max-w-[92px]',
    titleText: 'text-[10px] leading-[12px] font-semibold',
    metaText: 'text-[9px] leading-[11px] font-medium',
    iconContainer: 'size-4 rounded-md',
    icon: 'size-3',
    personBadge:
      'h-4 px-1 text-[9px] gap-0.5 [&>svg]:size-2 [&>svg]:shrink-0'
  },
  medium: {
    rootSpacing: 'px-1.25 py-0.75',
    rootText: 'text-xs',
    contentGap: 'gap-0.25',
    condensedRowGap: 'gap-1',
    condensedPersonBadgeMaxWidth: 'max-w-[120px]',
    titleText: 'text-[11px] leading-[14px] font-semibold',
    metaText: 'text-[10px] leading-[13px]',
    iconContainer: 'size-4.5 rounded-lg',
    icon: 'size-3.5',
    personBadge:
      'h-4.5 px-1.5 text-[10px] gap-0.5 [&>svg]:size-2.5 [&>svg]:shrink-0'
  },
  large: {
    rootSpacing: 'px-1.5 py-1',
    rootText: 'text-sm',
    contentGap: 'gap-0.5',
    condensedRowGap: 'gap-1',
    condensedPersonBadgeMaxWidth: 'max-w-[120px]',
    titleText: 'text-sm leading-[18px] font-semibold',
    metaText: 'text-xs leading-[16px]',
    iconContainer: 'size-4.5 rounded-lg',
    icon: 'size-3.5',
    personBadge:
      'h-5 px-1.5 text-sm gap-1 [&>svg]:size-3 [&>svg]:shrink-0'
  }
};

const LAYOUT_THRESHOLDS = {
  withPersonBadge: { full: [64, 128], compact: [34, 96] },
  withoutPersonBadge: { full: [42, 84], compact: [28, 72] }
} as const;

function resolveUnmeasuredLayout(
  heightTier: BadgeHeightTier,
  showPersonBadge: boolean
): BadgeLayout {
  if (heightTier === 'large') return 'full';
  if (heightTier === 'medium') return showPersonBadge ? 'compact' : 'full';

  return 'minimal';
}

export function resolveBadgeHeightTier(height: number): BadgeHeightTier {
  if (height <= 24) return 'tiny';
  if (height <= 34) return 'small';
  if (height <= 58) return 'medium';

  return 'large';
}

export function resolveBadgeLayout(params: {
  height: number;
  width: number;
  showPersonBadge: boolean;
  heightTier: BadgeHeightTier;
}): BadgeLayout {
  if (params.height <= 0 || params.width <= 0) {
    return resolveUnmeasuredLayout(params.heightTier, params.showPersonBadge);
  }

  if (params.heightTier === 'tiny') return 'minimal';

  const thresholds =
    LAYOUT_THRESHOLDS[
      params.showPersonBadge ? 'withPersonBadge' : 'withoutPersonBadge'
    ];
  const [minFullH, minFullW] = thresholds.full;
  const [minCompactH, minCompactW] = thresholds.compact;

  if (params.height >= minFullH && params.width >= minFullW) return 'full';
  if (params.height >= minCompactH && params.width >= minCompactW) {
    return 'compact';
  }

  return 'minimal';
}

export function getBadgeSizeClasses(
  heightTier: BadgeHeightTier
): BadgeSizeClasses {
  return BADGE_SIZE_BY_TIER[heightTier];
}
