import type {
  BadgeHeightTier,
  BadgeLayout
} from '@/@types/common/components/big-calendar/shared/month-event-badge/badge-layout-utils';

export type {
  BadgeHeightTier,
  BadgeLayout
} from '@/@types/common/components/big-calendar/shared/month-event-badge/badge-layout-utils';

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
    if (params.heightTier === 'large') return 'full';
    if (params.heightTier === 'medium') {
      return params.showPersonBadge ? 'compact' : 'full';
    }

    return 'minimal';
  }

  if (params.heightTier === 'tiny') return 'minimal';

  const minFullHeight = params.showPersonBadge ? 64 : 42;
  const minCompactHeight = params.showPersonBadge ? 34 : 28;
  const minFullWidth = params.showPersonBadge ? 128 : 84;
  const minCompactWidth = params.showPersonBadge ? 96 : 72;

  if (params.height >= minFullHeight && params.width >= minFullWidth) {
    return 'full';
  }

  if (params.height >= minCompactHeight && params.width >= minCompactWidth) {
    return 'compact';
  }

  return 'minimal';
}

export function getBadgeSizeClasses(heightTier: BadgeHeightTier) {
  const isVerySmall = heightTier === 'tiny';
  const isSmall = heightTier === 'small';
  const isMedium = heightTier === 'medium';

  return {
    rootSpacing: isVerySmall
      ? 'px-1 py-0.5'
      : isSmall
        ? 'px-1 py-0.5'
        : isMedium
          ? 'px-1.25 py-0.75'
          : 'px-1.5 py-1',
    rootText: isVerySmall
      ? 'text-[9px]'
      : isSmall
        ? 'text-[10px]'
        : isMedium
          ? 'text-xs'
          : 'text-sm',
    contentGap: heightTier === 'large' ? 'gap-0.5' : 'gap-0.25',
    condensedRowGap: isVerySmall ? 'gap-0.5' : isSmall ? 'gap-[3px]' : 'gap-1',
    condensedPersonBadgeMaxWidth: isVerySmall
      ? 'max-w-[72px]'
      : isSmall
        ? 'max-w-[92px]'
        : 'max-w-[120px]',
    titleText: isVerySmall
      ? 'text-[9px] leading-[11px] font-semibold tracking-tight'
      : isSmall
        ? 'text-[10px] leading-[12px] font-semibold'
        : isMedium
          ? 'text-[11px] leading-[14px] font-semibold'
          : 'text-sm leading-[18px] font-semibold',
    metaText: isVerySmall
      ? 'text-[8px] leading-[10px] font-medium'
      : isSmall
        ? 'text-[9px] leading-[11px] font-medium'
        : isMedium
          ? 'text-[10px] leading-[13px]'
          : 'text-xs leading-[16px]',
    iconContainer: isVerySmall
      ? 'size-3.5 rounded-md'
      : isSmall
        ? 'size-4 rounded-md'
        : 'size-4.5 rounded-lg',
    icon: isVerySmall ? 'size-2.5' : isSmall ? 'size-3' : 'size-3.5',
    personBadge: isVerySmall
      ? 'h-3.5 px-1 text-[8px] gap-0.5 [&>svg]:size-2 [&>svg]:shrink-0'
      : isSmall
        ? 'h-4 px-1 text-[9px] gap-0.5 [&>svg]:size-2 [&>svg]:shrink-0'
        : isMedium
          ? 'h-4.5 px-1.5 text-[10px] gap-0.5 [&>svg]:size-2.5 [&>svg]:shrink-0'
          : 'h-5 px-1.5 text-sm gap-1 [&>svg]:size-3 [&>svg]:shrink-0'
  };
}
